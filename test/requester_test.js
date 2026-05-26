
/**
 * Module dependencies.
 */

const _ = require('lodash');
const Client = require('../src/index');
const config = require('./config');
const should = require('should');

/**
 * Test `Requester`.
 */

describe('Requester', () => {
  it('should throw an error if version does not support a given method', async () => {
    try {
      await new Client(_.defaults({ version: '0.12.0' }, config.bitcoin)).getHashesPerSec();

      should.fail();
    } catch (e) {
      should(e).be.an.instanceOf(Error);
      should(e.message).equal('Method "gethashespersec" is not supported by version "0.12.0"');
    }
  });

  it('should support scantxoutset on versions 0.17.0 and above', async () => {
    const client = new Client(_.defaults({ version: '0.17.0' }, config.bitcoin));
    let requestBody;

    client.request.postAsync = options => {
      requestBody = JSON.parse(options.body);

      return Promise.resolve({
        body: JSON.stringify({ error: null, result: 'ok' }),
        headers: { 'content-type': 'application/json' },
        statusCode: 200
      });
    };

    const result = await client.scantxoutset('status');

    should(result).equal('ok');
    should(requestBody.method).equal('scantxoutset');
  });
});
