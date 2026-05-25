
/**
 * Default config for Docker-based test suite.
 */

/**
 * Export services config.
 */

const bitgesell = {
  host: 'localhost',
  password: 'localuser',
  port: 8334,
  username: 'foo'
};

const bitgesellMultiWallet = {
  host: 'localhost',
  password: 'bar',
  port: 18453,
  username: 'foo'
};

const bitgesellSsl = {
  host: 'localhost',
  password: 'bar',
  port: 18463,
  username: 'foo'
};

const bitgesellUsernameOnly = {
  host: 'localhost',
  port: 18473,
  username: 'foo'
};

// Keep legacy bitcoin-* names wired to the Bitgesell config while the upstream
// bitcoin-core test suite is being migrated file-by-file.
module.exports = {
  // Backwards-compatible aliases used by existing tests inherited from bitcoin-core.
  bitcoin: bitgesell,
  bitcoinMultiWallet: bitgesellMultiWallet,
  bitcoinSsl: bitgesellSsl,
  bitcoinUsernameOnly: bitgesellUsernameOnly,
  bitgesell,
  bitgesellMultiWallet,
  bitgesellSsl,
  bitgesellUsernameOnly
};
