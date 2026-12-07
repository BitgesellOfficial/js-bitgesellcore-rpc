"use strict";
// Standalone regression: execute the unchanged production parser with mock
// local dependencies. No RPC connections, secrets or npm installation needed.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "..", "src", "parser.js"), "utf8");
class RpcError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}
const lodash = {
  get(obj, dotted, fallback) {
    let value = obj;
    for (const key of dotted.split(".")) value = value == null ? undefined : value[key];
    return value === undefined ? fallback : value;
  },
  has(obj, key) { return obj != null && Object.prototype.hasOwnProperty.call(obj, key); }
};
const moduleStub = { exports: {} };
vm.runInNewContext(source, {
  module: moduleStub,
  Buffer,
  require(name) {
    if (name === "json-bigint") return () => ({ parse: JSON.parse });
    if (name === "./errors/rpc-error") return RpcError;
    if (name === "lodash") return lodash;
    throw new Error("Unexpected dependency: " + name);
  }
}, { filename: "src/parser.js" });
const Parser = moduleStub.exports;
function response(body, headers = {}) {
  return { statusCode: 200, headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) };
}

test("JSON-RPC 2.0 success without error field is accepted", () => {
  assert.equal(new Parser().rpc(response({ jsonrpc: "2.0", id: 1, result: 42 })), 42);
});
test("falsy success results without error are preserved", () => {
  for (const value of [false, 0, "", null]) {
    assert.equal(new Parser().rpc(response({ id: 2, result: value })), value);
  }
});
test("mixed batch: omitted error, null error and actual error", () => {
  const rows = [
    { id: 1, result: "ok" },
    { id: 2, result: false, error: null },
    { id: 3, result: null, error: { code: -42, message: "bad request" } }
  ];
  const values = new Parser().rpc(response(rows));
  assert.equal(values[0], "ok");
  assert.equal(values[1], false);
  assert.equal(values[2].code, -42);
  assert.equal(values[2].message, "bad request");
});
test("legacy explicit error:null remains accepted", () => {
  assert.equal(new Parser().rpc(response({ id: 4, result: "ok", error: null })), "ok");
});
test("actual RPC error retains code and message", () => {
  assert.throws(
    () => new Parser().rpc(response({ id: 5, error: { code: -32601, message: "missing method" } })),
    e => e instanceof RpcError && e.code === -32601 && e.message === "missing method"
  );
});
test("missing result without an error remains a parse error", () => {
  assert.throws(
    () => new Parser().rpc(response({ id: 6 })),
    e => e instanceof RpcError && e.code === -32700 && e.message.includes("Missing")
  );
});
test("header-enabled success still returns original headers", () => {
  const output = new Parser({ headers: true }).rpc(response({ id: 7, result: 12 }, { "x-request-id": "abc" }));
  assert.equal(output[0], 12);
  assert.equal(output[1]["x-request-id"], "abc");
});
