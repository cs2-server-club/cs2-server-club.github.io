/**
 * CS2 SERVER — Steam OpenID 2.0 auth for Cloudflare Workers.
 * Configure SITE_ORIGIN and SESSION_SECRET in Worker settings.
 */
const enc = new TextEncoder();
const b64u = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const fromB64u = (s) => Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")+"=".repeat((4-s.length%4)%4)), c=>c.charCodeAt(0));
const cookie = (name,value,extra="") => `${name}=${value}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=600${extra}`;
const headers = {"content-type":"text/plain; charset=utf-8","cache-control":"no-store"};
async function sign(payload, secret) {
  const data=b64u(enc.encode(JSON.stringify(payload)));
  const key=await crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  const sig=await crypto.subtle.sign("HMAC",key,enc.encode(data));
  return data+"."+b64u(sig);
}
async function verify(token, secret) {
  const [data,sig]=String(token||"").split(".");
  if(!data||!sig) return null;
  const key=await crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["verify"]);
  const ok=await crypto.subtle.verify("HMAC",key,fromB64u(sig),enc.encode(data));
  if(!ok) return null;
  const p=JSON.parse(new TextDecoder().decode(fromB64u(data)));
  return p.exp>Date.now()/1000?p:null;
}
function redirect(url, extraHeaders={}) { return new Response(null,{status:302,headers:{location:url,...extraHeaders}}); }
export default {
 async fetch(request,env) {
  const u=new URL(request.url), site=(env.SITE_ORIGIN||"").replace(/\/$/,"");
  if(!site||!env.SESSION_SECRET||env.SESSION_SECRET.length<32) return new Response("Worker setup incomplete: set SITE_ORIGIN and a 32+ character SESSION_SECRET.",{status:503,headers});
  if(request.method==="OPTIONS") return new Response(null,{status:204,headers:{"access-control-allow-origin":site,"access-control-allow-methods":"GET, OPTIONS","access-control-allow-headers":"Authorization","access-control-max-age":"86400","vary":"Origin"}});
  if(request.method!=="GET") return new Response("Method not allowed",{status:405,headers});
  if(u.pathname==="/auth/steam") {
   const state=b64u(crypto.getRandomValues(new Uint8Array(24)));
   const callback=u.origin+"/auth/steam/callback";
   const p=new URLSearchParams({openid_ns:"http://specs.openid.net/auth/2.0",openid_mode:"checkid_setup",openid_return_to:callback,openid_realm:u.origin+"/",openid_identity:"http://specs.openid.net/auth/2.0/identifier_select",openid_claimed_id:"http://specs.openid.net/auth/2.0/identifier_select",openid_state:state});
   return redirect("https://steamcommunity.com/openid/login?"+p.toString(),{ "set-cookie":cookie("cs2_steam_state",state) });
  }
  if(u.pathname==="/auth/steam/callback") {
   const stateCookie=request.headers.get("cookie")||"";
   const match=stateCookie.match(/(?:^|; )cs2_steam_state=([^;]+)/);
   const state=u.searchParams.get("state");
   const clear="; Max-Age=0";
   if(!match||!state||match[1]!==state||u.searchParams.get("openid_return_to")!==u.origin+"/auth/steam/callback?state="+encodeURIComponent(state)) return new Response("Steam login state check failed. Please try again.",{status:400,headers:{...headers,"set-cookie":cookie("cs2_steam_state","",clear)}});
   const claimed=u.searchParams.get("openid_claimed_id")||"";
   const identity=u.searchParams.get("openid_identity")||"";
   const m=claimed.match(/^https:\/\/steamcommunity\.com\/openid\/id\/(\d{17})$/);
   if(!m||identity!==claimed||u.searchParams.get("openid_mode")!=="id_res") return new Response("Steam identity was not valid.",{status:400,headers});
   const check=new URLSearchParams(u.searchParams);
   check.set("openid_mode","check_authentication");
   const result=await fetch("https://steamcommunity.com/openid/login",{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},body:check.toString()});
   const body=await result.text();
   if(!result.ok||!/^is_valid:true\s*$/m.test(body)) return new Response("Steam could not verify this login.",{status:401,headers});
   const token=await sign({steamId:m[1],exp:Math.floor(Date.now()/1000)+7*24*3600},env.SESSION_SECRET);
   return redirect(site+"/#steam_token="+encodeURIComponent(token),{"set-cookie":cookie("cs2_steam_state","",clear)});
  }
  if(u.pathname==="/api/me") {
   const auth=request.headers.get("authorization")||"";
   const p=await verify(auth.startsWith("Bearer ")?auth.slice(7):"",env.SESSION_SECRET);
   return Response.json(p?{authenticated:true,steamId:p.steamId}:{authenticated:false},{headers:{"cache-control":"no-store","access-control-allow-origin":site,"access-control-allow-headers":"Authorization","vary":"Origin"}});
  }
  if(u.pathname==="/api/logout") return Response.json({ok:true},{headers:{"cache-control":"no-store"}});
  return new Response("CS2 SERVER Steam Auth Worker",{headers});
 }
};
