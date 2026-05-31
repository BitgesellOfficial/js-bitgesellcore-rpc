
/**
 * Module dependencies.
 */

const Client = require('../src/index');
const should = require('should');

/**
 * Test `Client#command` wallet routing.
 */

describe('Client#command wallet routing', () => {
  function createClient() {
    const client = new Client({
      host: 'localhost',
      password: 'bar',
      port: 18453,
      username: 'foo',
      version: '0.17.0',
      wallet: 'wallet.dat'
    });

    client.request.postAsync = request => {
      client.lastRequest = request;

      const isBatch = Array.isArray(JSON.parse(request.body));
      const body = isBatch ? [{ error: null, id: '1-0', result: 0 }] : { error: null, id: '1', result: 0 };

      return {
        body: JSON.stringify(body),
        headers: { 'content-type': 'application/json' },
        statusCode: 200
      };
    };

    return client;
  }

  it('routes mixed-case single wallet commands through the selected wallet', async () => {
    const client = createClient();

    const result = await client.command('getBalance');

    should(result).equal(0);
    should(client.lastRequest.uri).equal('/wallet/wallet.dat');
  });

  it('routes mixed-case batch wallet commands through the selected wallet', async () => {
    const client = createClient();

    const result = await client.command([{ method: 'getBalance', parameters: [] }]);

    should(result).deepEqual([0]);
    should(client.lastRequest.uri).equal('/wallet/wallet.dat');
  });

  it('routes mixed-case batch commands through the selected wallet when any entry is wallet-scoped', async () => {
    const client = createClient();

    const result = await client.command([
      { method: 'getBlockHash', parameters: [0] },
      { method: 'getBalance', parameters: [] }
    ]);

    should(result).deepEqual([0]);
    should(client.lastRequest.uri).equal('/wallet/wallet.dat');
  });

  it('does not route mixed-case non-wallet commands through the selected wallet', async () => {
    const client = createClient();

    const result = await client.command('getBlockHash', 0);

    should(result).equal(0);
    should(client.lastRequest.uri).equal('/');
  });
});
