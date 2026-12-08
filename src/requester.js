
/**
 * Module dependencies.
 */

const _ = require('lodash');

// Date.now() alone produces duplicate RPC ids for calls within one millisecond.
// Use a module-wide counter so separate Requester instances also stay distinct.
let requestNonce = 0;

/**
 * Export Requester class.
 */

module.exports = class Requester {
  constructor({ methods = {}, version } = {}) {
    this.methods = methods;
    this.version = version;
  }

  /**
  * Prepare rpc request.
  */

  prepare({ method, parameters = [], suffix }) {
    method = method.toLowerCase();

    if (this.version && !_.get(this.methods[method], 'supported', false)) {
      throw new Error(`Method "${method}" is not supported by version "${this.version}"`);
    }

    return {
      id: `${Date.now()}-${++requestNonce}${suffix !== undefined ? `-${suffix}` : ''}`,
      method,
      params: parameters
    };
  }
};
