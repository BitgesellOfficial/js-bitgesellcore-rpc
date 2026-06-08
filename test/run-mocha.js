'use strict';

const path = require('path');
const { spawnSync } = require('child_process');

process.env.NODE_ENV = 'test';

const mochaBin = path.join(__dirname, '..', 'node_modules', 'mocha', 'bin', 'mocha');
const result = spawnSync(process.execPath, [
  mochaBin,
  '--timeout',
  '20000',
  '--recursive',
  '--require',
  'should'
].concat(process.argv.slice(2)), {
  cwd: path.join(__dirname, '..'),
  env: process.env,
  stdio: 'inherit'
});

if (result.error) {
  throw result.error;
}

process.exit(result.status === null ? 1 : result.status);
