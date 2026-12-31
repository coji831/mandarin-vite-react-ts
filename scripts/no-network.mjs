/**
 * no-network.mjs - unit test guard: a test may only connect to a server its own process started.
 * A database, Redis or HTTP service on this machine or elsewhere makes the test file fail.
 */
import net from "node:net";

export function blockNetwork() {
  const own = new Set();
  const blocked = new Set();
  const { listen } = net.Server.prototype;
  const { connect } = net.Socket.prototype;

  const remember = (server) => {
    const at = server.address();
    if (at && typeof at === "object") own.add(at.port);
  };
  net.Server.prototype.listen = function (...args) {
    this.once("listening", () => remember(this));
    const result = listen.apply(this, args);
    remember(this); // a request can be sent before "listening" fires
    return result;
  };

  net.Socket.prototype.connect = function (...args) {
    const first = Array.isArray(args[0]) ? args[0][0] : args[0];
    const target =
      typeof first === "object" ? first : { port: first, host: String(args[1] ?? "localhost") };
    const isPipe = Boolean(target.path) || Number.isNaN(Number(target.port));
    if (isPipe || own.has(Number(target.port))) return connect.apply(this, args);
    const where = `${target.host ?? "localhost"}:${target.port}`;
    blocked.add(where);
    process.nextTick(() => this.destroy(new Error(`unit test tried to connect to ${where}`)));
    return this;
  };

  return () => {
    if (blocked.size === 0) return;
    const list = [...blocked].join(", ");
    blocked.clear();
    throw new Error(
      `Unit tests must not use the network; tried ${list}. Fake it, or move the test to tests/integration.`,
    );
  };
}
