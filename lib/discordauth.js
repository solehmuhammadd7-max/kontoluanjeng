// Login via Discord OAuth2 — cek keanggotaan server + role tanpa bot token.
// Scope "identify guilds.members.read" membolehkan kita baca data member
// (roles, nickname) DIRI SENDIRI di satu server, memakai token milik user.

const crypto = require("crypto");
const API = "https://discord.com/api/v10";
const STATE_COOKIE = "nexotis_oauth_state";

function isLocal(req) {
  const host = String((req && req.headers && req.headers.host) || "");
  return host.startsWith("localhost") || host.startsWith("127.0.0.1");
}
function cookie(req, name, value, maxAge) {
  return `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${isLocal(req) ? "" : "; Secure"}`;
}

function envLengkap() {
  const wajib = ["DISCORD_CLIENT_ID", "DISCORD_CLIENT_SECRET", "DISCORD_REDIRECT_URI", "DISCORD_GUILD_ID", "SESSION_SECRET", "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"];
  return wajib.filter((k) => !String(process.env[k] || "").trim());
}

function buatUrlLogin(state) {
  const p = new URLSearchParams({
    client_id: process.env.DISCORD_CLIENT_ID.trim(),
    redirect_uri: process.env.DISCORD_REDIRECT_URI.trim(),
    response_type: "code",
    scope: "identify guilds.members.read",
    state,
    prompt: "none",
  });
  return `https://discord.com/oauth2/authorize?${p.toString()}`;
}

async function fetchJson(url, opts, timeoutMs = 8000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const r = await fetch(url, { ...opts, signal: ctl.signal });
    let data = null;
    try { data = await r.json(); } catch (e) { /* tanpa body */ }
    return { ok: r.ok, status: r.status, data };
  } finally { clearTimeout(t); }
}

async function tukarCode(code) {
  const body = new URLSearchParams({
    client_id: process.env.DISCORD_CLIENT_ID.trim(),
    client_secret: process.env.DISCORD_CLIENT_SECRET.trim(),
    grant_type: "authorization_code",
    code,
    redirect_uri: process.env.DISCORD_REDIRECT_URI.trim(),
  });
  const r = await fetchJson(`${API}/oauth2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!r.ok || !r.data || !r.data.access_token) {
    const e = new Error("Gagal menukar kode login Discord.");
    e.detail = r.data;
    throw e;
  }
  return r.data.access_token;
}

async function ambilProfil(token) {
  const r = await fetchJson(`${API}/users/@me`, { headers: { Authorization: `Bearer ${token}` } });
  if (!r.ok || !r.data || !r.data.id) throw new Error("Gagal membaca profil Discord.");
  return r.data;
}

// null = bukan anggota server.
async function ambilMember(token) {
  const gid = process.env.DISCORD_GUILD_ID.trim();
  const r = await fetchJson(`${API}/users/@me/guilds/${gid}/member`, { headers: { Authorization: `Bearer ${token}` } });
  if (r.status === 404 || r.status === 403) return null;
  if (!r.ok || !r.data) throw new Error("Gagal membaca data member server Discord.");
  return r.data;
}

function avatarUrl(user, member) {
  const gid = process.env.DISCORD_GUILD_ID.trim();
  if (member && member.avatar) {
    const ext = member.avatar.startsWith("a_") ? "gif" : "png";
    return `https://cdn.discordapp.com/guilds/${gid}/users/${user.id}/avatars/${member.avatar}.${ext}?size=256`;
  }
  if (user.avatar) {
    const ext = user.avatar.startsWith("a_") ? "gif" : "png";
    return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${ext}?size=256`;
  }
  return null;
}

module.exports = {
  STATE_COOKIE, newState: () => crypto.randomBytes(16).toString("hex"),
  stateCookie: (req, s) => cookie(req, STATE_COOKIE, s, 600),
  clearStateCookie: (req) => cookie(req, STATE_COOKIE, "", 0),
  envLengkap, buatUrlLogin, tukarCode, ambilProfil, ambilMember, avatarUrl,
};
