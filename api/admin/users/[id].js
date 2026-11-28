const kvStore = require("../../../lib/kv");
const { getUserFromReq, sanitizeUser } = require("../../../lib/auth");

// PATCH  { status: "approved" | "ditolak" } -> buka / blokir akses website
// DELETE                                      -> hapus akun dari website
// Pangkat & akses High Command TIDAK diedit di sini: itu ikut role Discord
// (lib/pangkat.js) dan disinkronkan otomatis setiap kali anggota login.
module.exports = async (req, res) => {
  try {
    const me = await getUserFromReq(req);
    if (!me) return res.status(401).json({ error: "Belum login." });
    if (!me.isHighCommand) return res.status(403).json({ error: "Khusus High Command." });

    const { id } = req.query;
    const users = await kvStore.getUsers();
    const target = users.find((u) => u.id === id);
    if (!target) return res.status(404).json({ error: "User tidak ditemukan." });

    if (req.method === "PATCH") {
      const { status } = req.body || {};
      if (!["approved", "ditolak"].includes(status)) return res.status(400).json({ error: "Status tidak valid." });
      if (target.id === me.id) return res.status(400).json({ error: "Tidak bisa memblokir akun sendiri." });
      target.status = status;
      await kvStore.setUsers(users);
      return res.json({ ok: true, user: sanitizeUser(target) });
    }

    if (req.method === "DELETE") {
      if (target.id === me.id) return res.status(400).json({ error: "Tidak bisa menghapus akun sendiri." });
      await kvStore.setUsers(users.filter((u) => u.id !== id));
      return res.json({ ok: true });
    }

    return res.status(405).json({ error: "Method tidak didukung." });
  } catch (err) {
    console.error("Error di /api/admin/users/[id]:", err);
    return res.status(500).json({ error: `Server error: ${err.message || "unknown error"}` });
  }
};
