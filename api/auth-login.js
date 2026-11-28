// Login & registrasi lewat Discord OAuth2 (satu endpoint, dua aksi, biar
// jumlah serverless function tidak nambah — limit 12 di Vercel Hobby):
//   GET /auth/discord           -> (rewrite) ?aksi=discord-start     : lempar ke Discord
//   GET /auth/discord/callback  -> (rewrite) ?aksi=discord-callback  : Discord balik ke sini
//
// Aturan masuk:
//   1. Harus akun Discord yang BERADA di server (DISCORD_GUILD_ID).
//   2. Harus punya minimal satu role rank yang terdaftar di lib/pangkat.js.
// Login pertama = otomatis membuat akun (registrasi). Pangkat & akses High
// Command selalu disinkronkan dari role Discord tiap kali login.

const crypto = require("crypto");
const kvStore = require("../lib/kv");
const { jakartaTodayISO } = require("../lib/waktu");
const { DEFAULT_ROLE_ID, rankDariRoles, jumlahRankAktif } = require("../lib/pangkat");
const { sessionCookie } = require("../lib/auth");
const dc = require("../lib/discordauth");
const { notifyAnggotaBaru } = require("../lib/discord");

const SESSION_TTL_SEC = 12 * 60 * 60;

// Nama dari Discord bebas karakter apa pun — buang karakter HTML biar aman ditampilkan.
const bersihNama = (t) => String(t || "").replace(/[<>"'`&]/g, "").replace(/\s+/g, " ").trim().slice(0, 100);

function redirectErr(res, msg) {
  res.statusCode = 302;
  res.setHeader("Location", `/index.html?err=${encodeURIComponent(msg)}`);
  res.end();
}

module.exports = async (req, res) => {
  const aksi = req.query && req.query.aksi;

  // ---------- 1) mulai login ----------
  if (aksi === "discord-start") {
    const kurang = dc.envLengkap();
    if (kurang.length) return redirectErr(res, `Konfigurasi server belum lengkap: ${kurang.join(", ")} belum diisi di Vercel.`);
    if (jumlahRankAktif() === 0) return redirectErr(res, "Belum ada Role ID rank yang diisi di lib/pangkat.js.");
    const state = dc.newState();
    res.setHeader("Set-Cookie", dc.stateCookie(req, state));
    res.statusCode = 302;
    res.setHeader("Location", dc.buatUrlLogin(state));
    return res.end();
  }

  // ---------- 2) callback dari Discord ----------
  if (aksi === "discord-callback") {
    const q = req.query || {};
    const stateCookie = req.cookies && req.cookies[dc.STATE_COOKIE];
    const bersihState = dc.clearStateCookie(req);

    if (q.error) { res.setHeader("Set-Cookie", bersihState); return redirectErr(res, "Login Discord dibatalkan."); }
    if (!q.code || !q.state || !stateCookie || q.state !== stateCookie) {
      res.setHeader("Set-Cookie", bersihState);
      return redirectErr(res, "Sesi login tidak valid atau kedaluwarsa. Coba lagi.");
    }
    const kurang = dc.envLengkap();
    if (kurang.length) { res.setHeader("Set-Cookie", bersihState); return redirectErr(res, `Konfigurasi server belum lengkap: ${kurang.join(", ")}.`); }

    let profil, member;
    try {
      const token = await dc.tukarCode(String(q.code));
      profil = await dc.ambilProfil(token);
      member = await dc.ambilMember(token);
    } catch (err) {
      console.error("[auth] discord error:", err.message, err.detail || "");
      res.setHeader("Set-Cookie", bersihState);
      return redirectErr(res, "Gagal terhubung ke Discord. Coba lagi sebentar lagi.");
    }

    if (!member) {
      res.setHeader("Set-Cookie", bersihState);
      return redirectErr(res, "Akun Discord kamu belum bergabung di server Kepolisian Nexotis.");
    }
    if (DEFAULT_ROLE_ID && !(member.roles || []).map(String).includes(DEFAULT_ROLE_ID)) {
      res.setHeader("Set-Cookie", bersihState);
      return redirectErr(res, "Kamu belum punya role Kepolisian di Discord, jadi belum bisa masuk.");
    }
    const rank = rankDariRoles(member.roles);
    if (!rank) {
      res.setHeader("Set-Cookie", bersihState);
      return redirectErr(res, "Kamu belum punya role pangkat kepolisian di Discord, jadi belum bisa masuk.");
    }

    // ----- buat / perbarui akun -----
    let user, baru = false;
    try {
      const users = await kvStore.getUsers();
      const discordId = String(profil.id);
      user = users.find((u) => u.discordId === discordId);
      const namaDc = member.nick || profil.global_name || profil.username;
      const avatarDc = dc.avatarUrl(profil, member);

      if (!user) {
        baru = true;
        user = {
          id: crypto.randomBytes(8).toString("hex"),
          discordId,
          username: profil.username,
          namaKarakter: bersihNama(namaDc) || profil.username,
          pangkat: rank.nama,
          isHighCommand: rank.hc,
          avatar: avatarDc,
          status: "approved",
          bergabung: jakartaTodayISO(),
        };
        users.push(user);
      } else {
        if (user.status === "ditolak") {
          res.setHeader("Set-Cookie", bersihState);
          return redirectErr(res, "Akun kamu diblokir High Command. Hubungi Perwira Tinggi.");
        }
        user.username = profil.username;
        user.pangkat = rank.nama;
        user.isHighCommand = rank.hc;
        user.status = "approved";
        // Foto custom (data:) milik user nggak ditimpa; foto dari Discord ikut diperbarui.
        if (!user.avatar || String(user.avatar).startsWith("https://cdn.discordapp.com/")) user.avatar = avatarDc;
      }
      await kvStore.setUsers(users);
    } catch (err) {
      console.error("[auth] gagal simpan akun:", err.message);
      res.setHeader("Set-Cookie", bersihState);
      return redirectErr(res, "Gagal menyimpan akun — cek koneksi Upstash di Environment Variables.");
    }

    if (baru) { try { await notifyAnggotaBaru(user); } catch (e) { /* notif opsional */ } }

    res.setHeader("Set-Cookie", [bersihState, sessionCookie(req, user.id, SESSION_TTL_SEC)]);
    res.statusCode = 302;
    res.setHeader("Location", "/dashboard.html");
    return res.end();
  }

  return res.status(400).json({ error: "Permintaan tidak dikenal." });
};
