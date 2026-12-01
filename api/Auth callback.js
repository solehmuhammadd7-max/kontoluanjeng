const handler = require("./auth-login");

module.exports = (req, res) => {
  req.query = { ...(req.query || {}), aksi: "discord-callback" };
  return handler(req, res);
};
