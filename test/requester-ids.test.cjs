'use strict';
// Regression exercises the published Requester implementation directly, with a
// deterministic clock and no RPC node, network, or third-party dependencies.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.resolve(__dirname, '../src/requester.js'), 'utf8');
let clock = 1796716800000;
class FixedDate extends Date {
  static now() { return clock; }
}
const lodash = {
  get(value, key, fallback) {
    const out = value == null ? undefined : value[key];
    return out === undefined ? fallback : out;
  }
};
const fixture = { exports: {} };
vm.runInNewContext(source, {
  module: fixture,
  Date: FixedDate,
  require(id) {
    if (id !== 'lodash') throw new Error('unexpected dependency: ' + id);
    return lodash;
  }
}, { filename: 'src/requester.js' });
const Requester = fixture.exports;

test('successive calls within the same millisecond have unique request ids', () => {
  const requester = new Requester();
  const a = requester.prepare({ method: 'GetBlockCount' });
  const b = requester.prepare({ method: 'GetBlockCount' });
  assert.notEqual(a.id, b.id);
  assert.equal(a.method, 'getblockcount');
  assert.equal(b.method, 'getblockcount');
});

test('concurrent client instances do not generate the same id', () => {
  const a = new Requester().prepare({ method: 'getblockcount' });
  const b = new Requester().prepare({ method: 'getblockcount' });
  assert.notEqual(a.id, b.id);
});

test('many requests in one clock tick remain distinct strings', () => {
  const requester = new Requester();
  const ids = Array.from({ length: 256 }, () =>
    requester.prepare({ method: 'getblockhash', parameters: [100] }).id);
  assert.equal(new Set(ids).size, 256);
  assert.ok(ids.every(id => typeof id === 'string' && id.startsWith('1796716800000')));
});

test('caller-specified suffix is preserved, including zero', () => {
  const a = new Requester();
  assert.match(a.prepare({ method: 'a', suffix: 0 }).id, /-0$/);
  assert.match(a.prepare({ method: 'a', suffix: 'batch-2' }).id, /-batch-2$/);
});

test('request method and parameters remain unchanged', () => {
  const requester = new Requester();
  const parameters = [2, { detailed: true }];
  const actual = requester.prepare({ method: 'GETBLOCK', parameters });
  assert.equal(actual.method, 'getblock');
  assert.equal(actual.params, parameters);
});

test('no input parameters still means an empty array', () => {
  const actual = new Requester().prepare({ method: 'getblockcount' });
  assert.equal(actual.params.length, 0);
});

test('request ids stay unique if the system clock jumps backwards', () => {
  const requester = new Requester();
  const previous = requester.prepare({ method: 'getblockcount' }).id;
  clock -= 15000;
  const next = requester.prepare({ method: 'getblockcount' }).id;
  assert.notEqual(previous, next);
  clock += 15000;
});

test('unsupported version-gated method continues to throw', () => {
  const requester = new Requester({ version: '0.12.0', methods: { test: { supported: false } } });
  assert.throws(() => requester.prepare({ method: 'TEST' }), /not supported by version/);
});

test('supported version-gated method continues to work', () => {
  const requester = new Requester({ version: '0.12.0', methods: { test: { supported: true } } });
  assert.equal(requester.prepare({ method: 'TEST' }).method, 'test');
});
