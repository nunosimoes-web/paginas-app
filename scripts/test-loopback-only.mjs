// Test-process preload, never imported by the application. Reject before DNS.
import net from 'node:net';
import { syncBuiltinESMExports } from 'node:module';
const connect = net.Socket.prototype.connect;
net.Socket.prototype.connect = function (...args) {
  const values = Array.isArray(args[0]) ? args[0] : args;
  const options = typeof values[0] === 'object' ? values[0] : { port: values[0], host: values[1] };
  if (options.path || !['127.0.0.1', '::1'].includes(options.host ?? options.hostname)) {
    throw new Error('Integration network blocked: only numeric loopback is allowed');
  }
  return connect.apply(this, args);
};
syncBuiltinESMExports();
const originalFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url);
  if (!['127.0.0.1', '[::1]'].includes(url.hostname)) throw new Error('Integration network blocked: only numeric loopback is allowed');
  return originalFetch(input, init);
};
