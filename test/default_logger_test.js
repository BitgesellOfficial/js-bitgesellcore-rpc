
/**
 * Module dependencies.
 */

const should = require('should');

/**
 * Test default logger configuration.
 */

describe('Default logger', () => {
  it('should use the bitgesell-core debug namespace', () => {
    const clientPath = require.resolve('../src/index');
    const debugnyanPath = require.resolve('debugnyan');
    const originalDebugnyan = require(debugnyanPath);
    let namespace;

    delete require.cache[clientPath];
    require.cache[debugnyanPath].exports = name => {
      namespace = name;

      return { debug() {} };
    };

    try {
      const Client = require('../src/index'); // eslint-disable-line global-require

      new Client(); // eslint-disable-line no-new

      should(namespace).equal('bitgesell-core');
    } finally {
      require.cache[debugnyanPath].exports = originalDebugnyan;
      delete require.cache[clientPath];
    }
  });
});
