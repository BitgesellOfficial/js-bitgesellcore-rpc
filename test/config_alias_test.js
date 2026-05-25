/**
 * Module dependencies.
 */

const config = require('./config');
const should = require('should');

/**
 * Test config aliases.
 */

describe('Configuration aliases', () => {
  it('should point legacy bitcoin aliases at Bitgesell service config', () => {
    should(config.bitcoin).equal(config.bitgesell);
    should(config.bitcoinMultiWallet).equal(config.bitgesellMultiWallet);
    should(config.bitcoinSsl).equal(config.bitgesellSsl);
    should(config.bitcoinUsernameOnly).equal(config.bitgesellUsernameOnly);
  });
});
