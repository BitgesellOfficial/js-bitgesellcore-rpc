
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
      .reply(
        500,
        '{ "result": null, "error": { "code": -18, "message": "Requested wallet does not exist or is not loaded" }, "id": "69837016239933" }',
        { 'Content-Type': 'application/json' }
      );

    try {
      await new Client(_.defaults({ wallet: 'foobar' }, config.bitgesellMultiWallet)).getWalletInfo();
    } catch (e) {
      should(e).be.an.instanceOf(RpcError);
      should(e.message).equal('Requested wallet does not exist or is not loaded');
      should(e.code).equal(-18);
    }
  });

  it('should parse rpc errors when the json content type includes parameters', async () => {
    nock(`http://${config.bitgesell.host}:${config.bitgesell.port}/`)
      .post('/')
      .reply(
        500,
        '{ "result": null, "error": { "code": -32603, "message": "Wallet failure" }, "id": "69837016239933" }',
        { 'Content-Type': 'application/json; charset=utf-8' }
      );

    try {
      await new Client(config.bitgesell).command('getwalletinfo');

      should.fail();
    } catch (e) {
      should(e).be.an.instanceOf(RpcError);
      should(e.message).equal('Wallet failure');
      should(e.code).equal(-32603);
    }
  });

  describe('headers', () => {
    it('should return the response headers if `headers` is enabled', async () => {
      nock(`http://${config.bitgesell.host}:${config.bitgesell.port}/`)
        .post('/')
        .reply(200, '{ "result": { "version": 170000 }, "error": null, "id": "69837016239933" }', {
          connection: 'close',
          'content-length': '76',
          'content-type': 'application/json',
          date: 'Thu, 28 May 2026 00:00:00 GMT'
        });

      const [info, headers] = await new Client(_.defaults({ headers: true }, config.bitgesell)).getNetworkInfo();

      should(info).be.an.Object();
      should(headers).have.properties('date', 'connection', 'content-length', 'content-type');
    });

    it('should return the response headers if `headers` is enabled and batching is used', async () => {
      nock(`http://${config.bitgesell.host}:${config.bitgesell.port}/`)
        .post('/')
        .reply(200, (uri, requestBody) => {
          const body = JSON.parse(requestBody);

          return JSON.stringify(body.map(request => ({
            error: null,
            id: request.id,
            result: '0.00000000'
          })));
        }, {
          connection: 'close',
          'content-length': '143',
          'content-type': 'application/json',
          date: 'Thu, 28 May 2026 00:00:00 GMT'
        });

      const batch = [
        { method: 'getbalance' },
        { method: 'getbalance' }
      ];
      const [addresses, headers] = await new Client(_.defaults({ headers: true }, config.bitgesell)).command(batch);

      should(addresses).have.length(batch.length);
      should(headers).have.properties('date', 'connection', 'content-length', 'content-type');
    });
  });
});
