/**
 * CS2 SERVER — verified Steam OpenID 2.0 login for Cloudflare Workers.
 * Required settings: SITE_ORIGIN and SESSION_SECRET (Secret type, 32+ chars).
 */
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const OPENID_NS = "http://specs.openid.net/auth/2.0";
const STEAM_ENDPOINT = "https://steamcommunity.com/openid/login";
const plainHeaders = { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" };

function toBase64Url(bytes) {
  let binary = "";
  for (const byte of new Uint8Array(bytes)) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}
function fromBase64Url(value) {
  const base64 = value.replaceAll("-", "+").replaceAll("_", "/");
  return Uint8Array.from(atob(base64 + "=".repeat((4 - base64.length % 4) % 4)), c => c.charCodeAt(0));
}
function cookie(name, value, maxAge) {
  return name + "=" + value + "; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=" + maxAge;
}
function redirect(location, extra = {}) {
  return new Response(null, { status: 302, headers: { location, ...extra } });
}
async function sign(payload, secret) {
  const data = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(data));
  return data + "." + toBase64Url(sig);
}
async function verify(token, secret) {
  const parts = String(token || "").split(".");
  if (parts.length !== 2) return null;
  try {
    const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    if (!await crypto.subtle.verify("HMAC", key, fromBase64Url(parts[1]), encoder.encode(parts[0]))) return null;
    const payload = JSON.parse(decoder.decode(fromBase64Url(parts[0])));
    return payload.exp > Math.floor(Date.now() / 1000) ? payload : null;
  } catch { return null; }
}
function cors(site) {
  return { "access-control-allow-origin": site, "access-control-allow-methods": "GET, OPTIONS", "access-control-allow-headers": "Authorization", "access-control-max-age": "86400", "vary": "Origin" };
}
function readCookie(request, name) {
  const item = (request.headers.get("Cookie") || "").split(";").map(x => x.trim()).find(x => x.startsWith(name + "="));
  return item ? item.slice(name.length + 1) : "";
}
function isSteamId(value) {
  return value.length === 17 && [...value].every(c => c >= "0" && c <= "9");
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const site = (env.SITE_ORIGIN || "").replace(/\/$/, "");
    const secret = env.SESSION_SECRET || "";
    if (!site || secret.length < 32) return new Response("Worker setup incomplete: set SITE_ORIGIN and a 32+ character SESSION_SECRET.", { status: 503, headers: plainHeaders });
    if (request.method === "OPTIONS") {
      const origin = request.headers.get("Origin");
      if (origin && origin !== site) return new Response("Forbidden", { status: 403, headers: plainHeaders });
      return new Response(null, { status: 204, headers: cors(site) });
    }
    if (request.method !== "GET") return new Response("Method not allowed", { status: 405, headers: plainHeaders });

    if (url.pathname === "/") return new Response("CS2 SERVER Steam Auth API is configured.", { headers: plainHeaders });

    if (url.pathname === "/auth/steam") {
      const state = toBase64Url(crypto.getRandomValues(new Uint8Array(24)));
      const callback = url.origin + "/auth/steam/callback";
      const params = new URLSearchParams();
      params.set("openid.ns", OPENID_NS);
      params.set("openid.mode", "checkid_setup");
      params.set("openid.return_to", callback + "?state=" + encodeURIComponent(state));
      params.set("openid.realm", url.origin + "/");
      params.set("openid.identity", OPENID_NS + "/identifier_select");
      params.set("openid.claimed_id", OPENID_NS + "/identifier_select");
      return redirect(STEAM_ENDPOINT + "?" + params.toString(), { "set-cookie": cookie("cs2_steam_state", state, 600) });
    }

    if (url.pathname === "/auth/steam/callback") {
      const state = url.searchParams.get("state") || "";
      const savedState = readCookie(request, "cs2_steam_state");
      const expectedReturnTo = url.origin + "/auth/steam/callback?state=" + encodeURIComponent(state);
      const returnedTo = url.searchParams.get("openid.return_to") || "";
      const clearCookie = cookie("cs2_steam_state", "", 0);
      if (!state || savedState !== state || returnedTo !== expectedReturnTo) {
        return new Response("Steam login state check failed. Please try again.", { status: 400, headers: { ...plainHeaders, "set-cookie": clearCookie } });
      }
      if (url.searchParams.get("openid.ns") !== OPENID_NS || url.searchParams.get("openid.mode") !== "id_res") {
        return new Response("Steam did not return a valid OpenID response.", { status: 400, headers: { ...plainHeaders, "set-cookie": clearCookie } });
      }
      const claimed = url.searchParams.get("openid.claimed_id") || "";
      const identity = url.searchParams.get("openid.identity") || "";
      const prefix = "https://steamcommunity.com/openid/id/";
      const steamId = claimed.startsWith(prefix) ? claimed.slice(prefix.length) : "";
      if (!isSteamId(steamId) || identity !== claimed) {
        return new Response("Steam identity is invalid.", { status: 400, headers: { ...plainHeaders, "set-cookie": clearCookie } });
      }
      const check = new URLSearchParams();
      for (const [key, value] of url.searchParams) if (key.startsWith("openid.")) check.append(key, value);
      check.set("openid.mode", "check_authentication");
      let result;
      try {
        result = await fetch(STEAM_ENDPOINT, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: check.toString() });
      } catch {
        return new Response("Could not contact Steam to verify this login.", { status: 502, headers: { ...plainHeaders, "set-cookie": clearCookie } });
      }
      const lines = (await result.text()).split("\n").map(line => line.trim());
      if (!result.ok || !lines.includes("is_valid:true")) {
        return new Response("Steam could not verify this login. Please try again.", { status: 401, headers: { ...plainHeaders, "set-cookie": clearCookie } });
      }
      const token = await sign({ steamId, exp: Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60 }, secret);
      return redirect(site + "/#steam_token=" + encodeURIComponent(token), { "set-cookie": clearCookie });
    }

    if (url.pathname === "/api/me") {
      const authorization = request.headers.get("Authorization") || "";
      const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
      const session = await verify(token, secret);
      return Response.json(session ? { authenticated: true, steamId: session.steamId } : { authenticated: false }, { headers: { ...cors(site), "cache-control": "no-store" } });
    }
    return new Response("Not found", { status: 404, headers: plainHeaders });
  }
};
