const kvStore = require("./kv");
const session = require("./session");

const SESSION_COOKIE = "nexotis_session";

function isLocal(req) {
  const host = String((req && req.headers && req.headers.host) || "");
  return host.startsWith("localhost") || host.startsWith("127.0.0.1");
}
function cookieStr(req, value, maxAge) {
  return `${SESSION_COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${isLocal(req) ? "" : "; Secure"}`;
}

async function getUserFromReq(req) {
  const token = req.cookies?.[SESSION_COOKIE];
  const payload = session.verify(token);
  if (!payload) return null;
  const users = await kvStore.getUsers();
  const u = users.find((x) => x.id === payload.userId);
  if (!u || u.status === "ditolak") return null; // akun diblokir High Command
  return u;
}

// Return string cookie (biar caller bisa gabung dengan cookie lain).
function sessionCookie(req, userId, maxAgeSec) {
  const token = session.sign({ userId, exp: Date.now() + maxAgeSec * 1000 });
  return cookieStr(req, token, maxAgeSec);
}
function clearSessionCookieStr(req) { return cookieStr(req, "", 0); }

function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash, ...rest } = user; // sisa data lama, jangan pernah bocor
  return rest;
}

module.exports = { getUserFromReq, sessionCookie, clearSessionCookieStr, sanitizeUser };
