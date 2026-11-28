// Daftar anggota (khusus High Command). Akun dibuat otomatis saat orang login
// lewat Discord, jadi tidak ada lagi "tambah anggota" manual / password.
const kvStore = require("../../lib/kv");
const { getUserFromReq, sanitizeUser } = require("../../lib/auth");

module.exports = async (req, res) => {
  const me = await getUserFromReq(req);
  if (!me) return res.status(401).json({ error: "Belum login." });
  if (!me.isHighCommand) return res.status(403).json({ error: "Khusus High Command." });
  if (req.method !== "GET") return res.status(405).json({ error: "Method tidak didukung." });
  const users = await kvStore.getUsers();
  res.json({ users: users.map(sanitizeUser) });
};
