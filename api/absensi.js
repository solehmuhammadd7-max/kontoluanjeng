const crypto = require("crypto");
const kvStore = require("../lib/kv");
const { getUserFromReq } = require("../lib/auth");
const { notifyLaporanMasuk } = require("../lib/discord");
const { uploadFotoKeCloudinary } = require("../lib/cloudinary");
const { jakartaTodayISO } = require("../lib/waktu");

module.exports = async (req, res) => {
  const user = await getUserFromReq(req);
  if (!user) return res.status(401).json({ error: "Belum login." });

  const absensiAll = await kvStore.getAbsensi();

  if (req.method === "GET") {
    const periodeMulai = await kvStore.getPeriodeMulai();
    return res.json({ absensi: absensiAll.filter((a) => a.userId === user.id), periodeMulai });
  }

  if (req.method === "POST") {
    const { tipe, tanggal, waktuMulai, waktuSelesai, cutiMulai, cutiSelesai, foto, keterangan } = req.body || {};
    const fotoList = Array.isArray(foto) ? foto.filter(Boolean) : [];
    if (!["hadir", "izin", "cuti"].includes(tipe)) return res.status(400).json({ error: "Tipe tidak valid." });
    if (tipe === "hadir" && (fotoList.length < 1 || fotoList.length > 3)) return res.status(400).json({ error: "Wajib 1–3 foto bukti untuk laporan hadir." });

    if (tipe === "hadir") {
      const tanggalCek = tanggal || jakartaTodayISO();
      const sudahAda = absensiAll.some(
        (a) => a.userId === user.id && a.tipe === "hadir" && a.tanggal === tanggalCek && a.status !== "ditolak"
      );
      if (sudahAda) return res.status(409).json({ error: "Kamu sudah punya laporan hadir untuk tanggal ini (masih pending/diterima)." });
    }

    const MAX_FOTO_BYTES = 1.5 * 1024 * 1024;
    const tooBig = fotoList.some((src) => typeof src === "string" && src.length * 0.75 > MAX_FOTO_BYTES);
    if (tooBig) return res.status(413).json({ error: "Salah satu foto masih terlalu besar. Coba upload ulang foto tersebut." });
    if (tipe === "cuti" && (!cutiMulai || !cutiSelesai)) return res.status(400).json({ error: "Periode cuti wajib diisi." });

    const statusAwal = "pending";
    const absensiId = crypto.randomBytes(8).toString("hex");

    let fotoUrls = [];
    try {
      fotoUrls = await Promise.all(
        fotoList.map((dataUrl, i) => uploadFotoKeCloudinary(dataUrl, `absensi/${absensiId}-${i}`))
      );
    } catch (e) {
      return res.status(500).json({ error: "Gagal mengunggah foto: " + e.message });
    }

    const record = {
      id: absensiId,
      userId: user.id,
      tanggal: tanggal || jakartaTodayISO(),
      tipe,
      waktuMulai: tipe === "hadir" ? waktuMulai : null,
      waktuSelesai: tipe === "hadir" ? waktuSelesai : null,
      cutiMulai: tipe === "cuti" ? cutiMulai : null,
      cutiSelesai: tipe === "cuti" ? cutiSelesai : null,
      foto: fotoUrls,
      keterangan: keterangan || "",
      status: statusAwal,
      alasan: null,
      createdAt: new Date().toISOString(),
    };
    absensiAll.push(record);
    await kvStore.setAbsensi(absensiAll);

    await notifyLaporanMasuk(user, record);
    return res.json({ ok: true, record });
  }

  res.status(405).json({ error: "Method tidak didukung." });
};
