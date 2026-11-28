const { clearSessionCookieStr } = require("../lib/auth");

module.exports = (req, res) => {
  res.setHeader("Set-Cookie", clearSessionCookieStr(req));
  res.json({ ok: true });
};
