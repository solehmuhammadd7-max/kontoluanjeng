const crypto = require("crypto");
const kvStore = require("../../lib/kv");
const { getUserFromReq, sanitizeUser } = require("../../lib/auth");
const { uploadFotoKeCloudinary } = require("../../lib/cloudinary");
const { kirimLogsGajiManual, notifyPromosiDiproses } = require("../../lib/discord");

const MAX_FOTO_BYTES = 1.5 * 1024 * 1024;
const MAX_TEKS_IKLAN = 1000;

module.exports = async (req, res) => {
  const user = await getUserFromReq(req);
  if (!user) return res.status(401).json({ error: "Belum login." });
  if (!user.isHighCommand) return res.status(403).json({ error: "Khusus High Command." });

  if (req.method === "GET") {
    const users = await kvStore.getUsers();
    const absensi = await kvStore.getAbsensi();
    const periodeMulai = await kvStore.getPeriodeMulai();
    const iklan = await kvStore.getIklan();
    const promosi = await kvStore.getPromosi();
    return res.json({ users: users.map(sanitizeUser), absensi, periodeMulai, iklan, promosi });
  }

  if (req.method === "POST") {
    const { tambahIklan, hapusIklan, kirimGajiManual, resetGaji, prosesPromosi } = req.body || {};

    if (prosesPromosi) {
      const { id, status, alasan } = prosesPromosi;
      if (!id || !["diterima", "ditolak"].includes(status)) {
        return res.status(400).json({ error: "Status tidak valid." });
      }

      const promosiAll = await kvStore.getPromosi();
      const permintaan = promosiAll.find((p) => p.id === id);
      if (!permintaan) return res.status(404).json({ error: "Pengajuan tidak ditemukan." });
      if (permintaan.status !== "pending") {
        return res.status(400).json({ error: "Pengajuan ini sudah diproses sebelumnya." });
      }

      permintaan.status = status;
      permintaan.diprosesOleh = user.username;
      permintaan.diprosesPada = new Date().toISOString();
      if (status === "ditolak") permintaan.alasan = alasan || null;

      const users = await kvStore.getUsers();
      const anggota = users.find((u) => u.id === permintaan.userId);
      if (status === "diterima" && anggota) {
        anggota.pangkat = permintaan.pangkatTarget;
        await kvStore.setUsers(users);
      }
      await kvStore.setPromosi(promosiAll);

      if (anggota) await notifyPromosiDiproses(anggota, user, permintaan);
      return res.json({ ok: true });
    }

    if (resetGaji) {
      const users = await kvStore.getUsers();
      users.forEach((u) => { u.gajiKlaimMinggu = null; });
      await kvStore.setUsers(users);
      return res.json({ ok: true, resetCount: users.length });
    }

    if (kirimGajiManual) {
      const namaPetugas = String(kirimGajiManual.namaPetugas || "").trim().slice(0, 100);
      const pangkat = String(kirimGajiManual.pangkat || "").trim().slice(0, 100);
      const jumlah = String(kirimGajiManual.jumlah || "").trim().slice(0, 200);
      const diberikanOleh = String(kirimGajiManual.diberikanOleh || `@${user.username}`).trim().slice(0, 100);

      if (!namaPetugas || !pangkat || !jumlah) {
        return res.status(400).json({ error: "Nama, Pangkat, dan Jumlah wajib diisi." });
      }

      await kirimLogsGajiManual({ namaPetugas, pangkat, jumlah, diberikanOleh });
      return res.json({ ok: true });
    }

    if (tambahIklan) {
      const teks = String(tambahIklan.teks || "").trim();
      const foto = tambahIklan.foto || null;
      if (!teks && !foto) return res.status(400).json({ error: "Isi teks atau foto iklan, minimal salah satu." });
      if (teks.length > MAX_TEKS_IKLAN) return res.status(400).json({ error: `Teks iklan maksimal ${MAX_TEKS_IKLAN} karakter.` });

      const iklanId = crypto.randomBytes(8).toString("hex");
      let fotoUrl = null;
      if (foto) {
        if (typeof foto !== "string" || !foto.startsWith("data:image/")) {
          return res.status(400).json({ error: "Format foto iklan tidak valid." });
        }
        if (foto.length * 0.75 > MAX_FOTO_BYTES) {
          return res.status(413).json({ error: "Foto iklan masih terlalu besar. Coba upload ulang." });
        }
        try {
          fotoUrl = await uploadFotoKeCloudinary(foto, `iklan/${iklanId}`);
        } catch (e) {
          return res.status(500).json({ error: "Gagal mengunggah foto: " + e.message });
        }
      }

      const iklanAll = await kvStore.getIklan();
      const record = {
        id: iklanId,
        teks,
        foto: fotoUrl,
        dibuatOleh: user.namaKarakter || user.username,
        createdAt: new Date().toISOString(),
      };
      iklanAll.unshift(record);
      await kvStore.setIklan(iklanAll);
      return res.json({ ok: true, iklan: record });
    }

    if (hapusIklan) {
      const iklanAll = await kvStore.getIklan();
      const filtered = iklanAll.filter((i) => i.id !== hapusIklan);
      await kvStore.setIklan(filtered);
      return res.json({ ok: true });
    }

    return res.status(400).json({ error: "Aksi tidak dikenal." });
  }

  res.status(405).json({ error: "Method tidak didukung." });
};
