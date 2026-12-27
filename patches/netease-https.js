// Upgrade plain HTTP Netease Music API requests to HTTPS to avoid timeouts,
// and align Bun.serve idleTimeout with nginx proxy_read_timeout (60s).
const NETEASE_HTTP_HOSTS = new Set(["music.163.com", "interface.music.163.com", "interface3.music.163.com"]);

const upgradeUrl = (raw) => {
  try {
    const u = new URL(raw);
    if (u.protocol === "http:" && NETEASE_HTTP_HOSTS.has(u.hostname)) {
      u.protocol = "https:";
      return u.toString();
    }
  } catch {
    // leave non-URL inputs untouched
  }
  return null;
};

const origFetch = globalThis.fetch.bind(globalThis);
globalThis.fetch = (input, init) => {
  if (typeof input === "string") {
    const upgraded = upgradeUrl(input);
    if (upgraded) input = upgraded;
  } else if (input instanceof URL) {
    const upgraded = upgradeUrl(input.toString());
    if (upgraded) input = new URL(upgraded);
  } else if (typeof Request !== "undefined" && input instanceof Request) {
    const upgraded = upgradeUrl(input.url);
    if (upgraded) input = new Request(upgraded, input);
  }
  return origFetch(input, init);
};

if (typeof Bun !== "undefined" && typeof Bun.serve === "function") {
  const origServe = Bun.serve.bind(Bun);
  Bun.serve = (options) => {
    if (options && typeof options === "object" && options.idleTimeout === undefined) {
      return origServe({ ...options, idleTimeout: 65 });
    }
    return origServe(options);
  };
}
