/**
 * CS2 SERVER — Steam OpenID 2.0 authentication for Cloudflare Workers.
 * Required Worker settings:
 *   SITE_ORIGIN = https://cs2-server-club.github.io
 *   SESSION_SECRET = random secret, at least 32 characters (Secret type)
 */
const encoder = new TextEncoder();
const textDecoder = new TextDecoder();
const OPENID_NS = "http://specs.openid.net/auth/2.0";
const STEAM_ENDPOINT = "https://steamcommunity.com/openid/login";
const responseHeaders = {
  "content-type": "text/plain; charset=utf-8",
  "cache-control": "no-store"
};

function base64url(bytes) {
  let binary = "";
  for (const byte of new Uint8Array(bytes)) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\\+/g, "-").replace(/\\//g, "_").replace(/=+$/, "");
}
function fromBase64url(value) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4);
  return Uint8Array.from(atob(padded), c => c.charCodeAt(0));
}
function cookie(name, value, maxAge) {
  return `${name}=${value}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${maxAge}`;
}
function redirect(location, headers = {}) {
  return new Response(null, { status: 302, headers: { location, ...headers } });
}
async function signSession(payload, secret) {
  const data = base64url(encoder.encode(JSON.stringify(payload)));
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(data));
  return data + "." + base64url(signature);
}
async function verifySession(token, secret) {
  const parts = String(token || "").split(".");
  if (parts.length !== 2) return null;
  try {
    const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    const valid = await crypto.subtle.verify("HMAC", key, fromBase64url(parts[1]), encoder.encode(parts[0]));
    if (!valid) return null;
    const payload = JSON.parse(textDecoder.decode(fromBase64url(parts[0])));
    return payload.exp > Math.floor(Date.now() / 1000) ? payload : null;
  } catch {
    return null;
  }
}
function corsHeaders(site) {
  return {
    "access-control-allow-origin": site,
    "access-control-allow-methods": "GET, OPTIONS",
    "access-control-allow-headers": "Authorization",
    "access-control-max-age": "86400",
    "vary": "Origin"
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const site = (env.SITE_ORIGIN || "").replace(/\\/$/, "");
    const secret = env.SESSION_SECRET || "";

    if (!site || secret.length < 32) {
      return new Response("Worker setup incomplete. Set SITE_ORIGIN and SESSION_SECRET in Worker settings.", { status: 503, headers: responseHeaders });
    }

    if (request.method === "OPTIONS") {
      const origin = request.headers.get("Origin");
      if (origin && origin !== site) return new Response("Forbidden", { status: 403, headers: responseHeaders });
      return new Response(null, { status: 204, headers: corsHeaders(site) });
    }
    if (request.method !== "GET") return new Response("Method not allowed", { status: 405, headers: responseHeaders });

    if (url.pathname === "/") {
      return new Response("CS2 SERVER Steam Auth API is configured.", { headers: responseHeaders });
    }

    if (url.pathname === "/auth/steam") {
      const state = base64url(crypto.getRandomValues(new Uint8Array(24)));
      const callback = url.origin + "/auth/steam/callback";
      const returnTo = callback + "?state=" + encodeURIComponent(state);
      const params = new URLSearchParams({
        "openid.ns": OPENID_NS,
        "openid.mode": "checkid_setup",
        "openid.return_to": returnTo,
        "openid.realm": url.origin + "/",
        "openid.identity": OPENID_NS + "/identifier_select",
        "openid.claimed_id": OPENID_NS + "/identifier_select"
      });
      return redirect(STEAM_ENDPOINT + "?" + params.toString(), {
        "set-cookie": cookie("cs2_steam_state", state, 600)
      });
    }

    if (url.pathname === "/auth/steam/callback") {
      const cookieHeader = request.headers.get("Cookie") || "";
      const match = cookieHeader.match(/(?:^|;\\s*)cs2_steam_state=([^;]+)/);
      const state = url.searchParams.get("state") || "";
      const expectedReturnTo = url.origin + "/auth/steam/callback?state=" + encodeURIComponent(state);
      const returnedTo = url.searchParams.get("openid.return_to") || "";
      const clearState = cookie("cs2_steam_state", "", 0);

      if (!match || !state || match[1] !== state || returnedTo !== expectedReturnTo) {
        return new Response("Steam login state check failed. Please try again.", {
          status: 400, headers: { ...responseHeaders, "set-cookie": clearState }
        });
      }

      if (url.searchParams.get("openid.ns") !== OPENID_NS ||
          url.searchParams.get("openid.mode") !== "id_res") {
        return new Response("Steam did not return a valid OpenID response.", {
          status: 400, headers: { ...responseHeaders, "set-cookie": clearState }
        });
      }

      const claimedId = url.searchParams.get("openid.claimed_id") || "";
      const identity = url.searchParams.get("openid.identity") || "";
      const steamMatch = claimedId.match(/^https:\\/\\/steamcommunity\\.com\\/openid\\/id\\/(\\d{17})$/);
      if (!steamMatch || identity !== claimedId) {
        return new Response("Steam identity is invalid.", {
          status: 400, headers: { ...responseHeaders, "set-cookie": clearState }
        });
      }

      const check = new URLSearchParams();
      for (const [key, value] of url.searchParams) {
        if (key.startsWith("openid.")) check.append(key, value);
      }
      check.set("openid.mode", "check_authentication");

      let verification;
      try {
        verification = await fetch(STEAM_ENDPOINT, {
          method: "POST",
          headers: { "content-type": "application/x-www-form-urlencoded" },
          body: check.toString()
        });
      } catch {
        return new Response("Could not contact Steam to verify this login.", {
          status: 502, headers: { ...responseHeaders, "set-cookie": clearState }
        });
      }
      const verificationText = await verification.text();
      if (!verification.ok || !/^is_valid:true\\s*$/m.test(verificationText)) {
        return new Response("Steam could not verify this login. Please try again.", {
          status: 401, headers: { ...responseHeaders, "set-cookie": clearState }
        });
      }

      const token = await signSession({
        steamId: steamMatch[1],
        exp: Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60
      }, secret);

      return redirect(site + "/#steam_token=" + encodeURIComponent(token), {
        "set-cookie": clearState
      });
    }

    if (url.pathname === "/api/me") {
      const authorization = request.headers.get("Authorization") || "";
      const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
      const session = await verifySession(token, secret);
      return Response.json(
        session ? { authenticated: true, steamId: session.steamId } : { authenticated: false },
        { headers: { ...corsHeaders(site), "cache-control": "no-store" } }
      );
    }

    return new Response("Not found", { status: 404, headers: responseHeaders });
  }
};
