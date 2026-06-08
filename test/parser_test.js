
/**
 * Module dependencies.
 */

const _ = require('lodash');
const Client = require('../src/index');
const RpcError = require('../src/errors/rpc-error');
const config = require('./config');
const nock = require('nock');
const should = require('should');

/**
 * Test `Parser`.
 */

afterEach(() => {
  if (nock.pendingMocks().length) {
    throw new Error('Unexpected pending mocks');
  }

  nock.cleanAll();
});

describe('Parser', () => {
  it('should throw an error with a generic message if one is not returned on the response', async () => {
    nock(`http://${config.bitgesell.host}:${config.bitgesell.port}/`)
      .post('/')
      .reply(200, '{ "result": null, "error": { "code": -32601 }, "id": "69837016239933"}');

    try {
      await new Client(config.bitgesell).command('foobar');

      should.fail();
    } catch (e) {
      should(e).be.an.instanceOf(RpcError);
      should(e.message).equal('An error occurred while processing the RPC call to BGLd');
      should(e.code).equal(-32601);
    }
  });

  it('should throw an error if the response does not include a `result`', async () => {
    nock(`http://${config.bitgesell.host}:${config.bitgesell.port}/`)
      .post('/')
      .reply(200, '{ "error": null, "id": "69837016239933"}');

    try {
      await new Client(config.bitgesell).command('foobar2');

      should.fail();
    } catch (e) {
      should(e).be.an.instanceOf(RpcError);
      should(e.message).equal('Missing `result` on the RPC call result');
      should(e.code).equal(-32700);
    }
  });

  it('should throw an error if the response is not successful but is json-formatted', async () => {
    nock(`http://${config.bitgesellMultiWallet.host}:${config.bitgesellMultiWallet.port}/`)
      .post('/wallet/foobar')
      .reply(200, '{ "result": null, "error": { "code": -18, "message": "Requested wallet does not exist or is not loaded" }, "id": "69837016239933"}');

    try {
      await new Client(_.defaults({ wallet: 'foobar' }, config.bitgesellMultiWallet)).getWalletInfo();
    } catch (e) {
      should(e).be.an.instanceOf(RpcError);
      should(e.message).equal('Requested wallet does not exist or is not loaded');
      should(e.code).equal(-18);
    }
  });

  describe('headers', () => {
    it('should return the response headers if `headers` is enabled', async () => {
      nock(`http://${config.bitgesell.host}:${config.bitgesell.port}/`)
        .post('/')
        .reply(200, '{ "result": { "version": 180000 }, "error": null, "id": "69837016239933"}', {
          connection: 'close',
          'content-length': '68',
          'content-type': 'application/json',
          date: 'Mon, 08 Jun 2026 00:00:00 GMT'
        });

      const [info, headers] = await new Client(_.defaults({ headers: true }, config.bitgesell)).getNetworkInfo();

      should(info).be.an.Object();
      should(headers).have.keys('date', 'connection', 'content-length', 'content-type');
    });

    it('should return the response headers if `headers` is enabled and batching is used', async () => {
      const batch = [
        { method: 'getbalance' },
        { method: 'getbalance' }
      ];
      nock(`http://${config.bitgesell.host}:${config.bitgesell.port}/`)
        .post('/')
        .reply(200, (uri, body) => JSON.parse(body).map((request, index) => ({
          error: null,
          id: request.id,
          result: index + 1
        })), {
          connection: 'close',
          'content-length': '107',
          'content-type': 'application/json',
          date: 'Mon, 08 Jun 2026 00:00:00 GMT'
        });

      const [addresses, headers] = await new Client(_.defaults({ headers: true }, config.bitgesell)).command(batch);

      should(addresses).have.length(batch.length);
      should(headers).have.keys('date', 'connection', 'content-length', 'content-type');
    });
  });
});
