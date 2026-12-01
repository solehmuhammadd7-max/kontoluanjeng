const crypto = require("crypto");
const kvStore = require("../lib/kv");
const { getUserFromReq, sanitizeUser } = require("../lib/auth");
const { PANGKAT_LIST } = require("../lib/pangkat");
const {
  TABEL_GAJI, getGajiPangkat, sudahKlaimMingguIni, bisaKlaimHariIni,
  MIN_HADIR_UNTUK_KLAIM_GAJI, hitungHadirMingguIni, klaimGaji,
} = require("../lib/gaji");
const {
  ARREST_TARGET_MINGGUAN, JAM_TARGET_MINGGUAN, getNextPangkat,
  getMondayISO, hitungProgresMingguIni, cekEligible,
} = require("../lib/promosi");
const { hitungRankDuty, JAM_RANK_PERTAMA, TAMBAHAN_JAM_PER_RANK } = require("../lib/rankduty");
const { notifyKlaimGaji, notifyPengajuanPromosi } = require("../lib/discord");
const { jakartaTodayISO } = require("../lib/waktu");

const MAX_AVATAR_CHARS = 500 * 1024;
const MAX_BANNER_CHARS = 160 * 1024;
const TEMA_PRESET = ["lspd", "nexotis", "natal", "malam", "biru", "hijau", "custom"];
const HEX = /^#[0-9a-fA-F]{6}$/;

function bersihTema(t) {
  if (!t || typeof t !== "object") return null;
  const preset = TEMA_PRESET.includes(t.preset) ? t.preset : "lspd";
  const out = { preset };
  if (t.v === 2) out.v = 2;
  if (preset === "custom") {
    ["aksen", "latar", "sisi"].forEach((k) => { if (HEX.test(String(t[k] || ""))) out[k] = String(t[k]).toLowerCase(); });
  }
  return out;
}

function effectiveMulai(periodeMulai, bergabung) {
  if (bergabung && bergabung > periodeMulai) return bergabung;
  return periodeMulai;
}

function calcTotalJamHadir(records, mulaiIso) {
  const todayStr = jakartaTodayISO();
  const mulai = mulaiIso || todayStr;
  let totalMinutes = 0;
  const hadirDays = new Set();
  records.forEach((a) => {
    if (a.status !== "diterima" || a.tipe !== "hadir") return;
    if (a.tanggal < mulai || a.tanggal > todayStr) return;
    hadirDays.add(a.tanggal);
    if (a.waktuMulai && a.waktuSelesai) {
      const [h1, m1] = a.waktuMulai.split(":").map(Number);
      const [h2, m2] = a.waktuSelesai.split(":").map(Number);
      let mins = (h2 * 60 + m2) - (h1 * 60 + m1);
      if (mins < 0) mins += 24 * 60;
      totalMinutes += mins;
    }
  });
  return { totalJam: totalMinutes / 60, hadir: hadirDays.size };
}

module.exports = async (req, res) => {
  const user = await getUserFromReq(req);
  if (!user) return res.status(401).json({ error: "Belum login." });

  if (req.method === "GET" && req.query && req.query.view === "struktur") {
    const users = await kvStore.getUsers();
    const members = users
      .filter((u) => (u.status || "approved") === "approved")
      .map((u) => {
        const s = sanitizeUser(u);
        return {
          id: s.id,
          username: s.username,
          namaKarakter: s.namaKarakter || "",
          pangkat: s.pangkat,
          isHighCommand: !!s.isHighCommand,
          avatar: s.avatar || null,
          banner: s.banner || null,
          bio: s.bio || "",
          discordId: s.discordId || "",
          info: s.info,
        };
      })
      .sort((a, b) => {
        const ia = PANGKAT_LIST.indexOf(a.pangkat);
        const ib = PANGKAT_LIST.indexOf(b.pangkat);
        const ra = ia === -1 ? PANGKAT_LIST.length : ia;
        const rb = ib === -1 ? PANGKAT_LIST.length : ib;
        if (ra !== rb) return ra - rb;
        return a.username.localeCompare(b.username);
      });
    return res.json({ members });
  }

  if (req.method === "GET" && req.query && req.query.view === "iklan") {
    const iklan = await kvStore.getIklan();
    return res.json({ iklan });
  }

  if (req.method === "GET" && req.query && req.query.view === "leaderboard") {
    const users = await kvStore.getUsers();
    const absensi = await kvStore.getAbsensi();
    const periodeMulai = await kvStore.getPeriodeMulai();
    const board = users
      .filter((u) => (u.status || "approved") === "approved")
      .map((u) => {
        const records = absensi.filter((a) => a.userId === u.id);
        const mulai = effectiveMulai(periodeMulai, u.bergabung);
        const { totalJam, hadir } = calcTotalJamHadir(records, mulai);
        const rd = hitungRankDuty(records);
        return {
          id: u.id,
          username: u.username,
          namaKarakter: u.namaKarakter || "",
          pangkat: u.pangkat,
          avatar: u.avatar || null,
          totalJam: Math.round(totalJam * 10) / 10,
          hadir,

          rank: rd.rank,
          rankTargetBerikut: rd.targetJam,
          jamMingguIni: rd.jamMingguIni,
        };
      })
      .filter((r) => r.totalJam > 0)
      .sort((a, b) => b.rank - a.rank || b.totalJam - a.totalJam || b.hadir - a.hadir)
      .slice(0, 5);
    return res.json({
      leaderboard: board,
      periodeMulai,
      rankInfo: { jamRankPertama: JAM_RANK_PERTAMA, tambahanPerRank: TAMBAHAN_JAM_PER_RANK },
    });
  }

  if (req.method === "POST") {
    const { klaimGaji: mauKlaim, updateProfile, namaKarakter, avatar, banner, bio, tema, ajukanPromosi } = req.body || {};

    if (ajukanPromosi) {
      const users = await kvStore.getUsers();
      const target = users.find((u) => u.id === user.id);
      if (!target) return res.status(404).json({ error: "Akun tidak ditemukan." });

      const pangkatTarget = getNextPangkat(target.pangkat);
      if (!pangkatTarget) return res.status(400).json({ error: "Kamu sudah berada di pangkat tertinggi." });

      const absensiUser = (await kvStore.getAbsensi()).filter((a) => a.userId === target.id);
      const arrestsUser = (await kvStore.getArrests()).filter((a) => a.dibuatOlehUserId === target.id);
      const progres = hitungProgresMingguIni(absensiUser, arrestsUser);

      if (!cekEligible(progres)) {
        return res.status(400).json({
          error: `Belum memenuhi target minggu ini: ${progres.jumlahArrest}/${ARREST_TARGET_MINGGUAN} arrest record, ${progres.jamDuty.toFixed(1)}/${JAM_TARGET_MINGGUAN} jam duty (yang sudah diterima HC).`,
        });
      }

      const promosiAll = await kvStore.getPromosi();
      const mingguIni = getMondayISO();
      const sudahAda = promosiAll.some((p) => p.userId === target.id && p.minggu === mingguIni && p.status !== "ditolak");
      if (sudahAda) return res.status(409).json({ error: "Kamu sudah punya pengajuan kenaikan pangkat untuk minggu ini." });

      const request = {
        id: crypto.randomBytes(8).toString("hex"),
        userId: target.id,
        pangkatSaat: target.pangkat,
        pangkatTarget,
        arrestCount: progres.jumlahArrest,
        jamDuty: Math.round(progres.jamDuty * 10) / 10,
        minggu: mingguIni,
        status: "pending",
        alasan: null,
        diprosesOleh: null,
        tanggal: new Date().toISOString(),
      };
      promosiAll.push(request);
      await kvStore.setPromosi(promosiAll);
      await notifyPengajuanPromosi(target, request);

      return res.json({ ok: true, request });
    }

    if (updateProfile) {
      const users = await kvStore.getUsers();
      const target = users.find((u) => u.id === user.id);
      if (!target) return res.status(404).json({ error: "Akun tidak ditemukan." });

      if (namaKarakter !== undefined) {
        target.namaKarakter = String(namaKarakter).replace(/[<>"'`&]/g, "").replace(/\s+/g, " ").trim().slice(0, 100);
      }
      if (bio !== undefined) {
        target.bio = String(bio).replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, 300);
      }
      if (banner !== undefined) {
        if (banner === null) {
          target.banner = null;
        } else {
          if (typeof banner !== "string" || !banner.startsWith("data:image/")) {
            return res.status(400).json({ error: "Format banner tidak valid." });
          }
          if (banner.length > MAX_BANNER_CHARS) {
            return res.status(400).json({ error: "Banner terlalu besar." });
          }
          target.banner = banner;
        }
      }
      if (tema !== undefined) {
        target.tema = tema === null ? null : bersihTema(tema);
      }
      if (avatar !== undefined) {
        if (avatar === null) {
          target.avatar = null;
        } else {
          if (typeof avatar !== "string" || !avatar.startsWith("data:image/")) {
            return res.status(400).json({ error: "Format foto profil tidak valid." });
          }
          if (avatar.length > MAX_AVATAR_CHARS) {
            return res.status(400).json({ error: "Foto profil terlalu besar." });
          }
          target.avatar = avatar;
        }
      }

      await kvStore.setUsers(users);
      return res.json({ ok: true, user: sanitizeUser(target) });
    }

    if (mauKlaim) {
      const users = await kvStore.getUsers();
      const target = users.find((u) => u.id === user.id);
      if (!target) return res.status(404).json({ error: "User tidak ditemukan." });

      const absensiAll = await kvStore.getAbsensi();
      const absensiUser = absensiAll.filter((a) => a.userId === user.id);

      const jumlah = klaimGaji(target, absensiUser);
      if (jumlah === "diluar-jadwal") {
        return res.status(400).json({
          error: "Pengambilan gaji cuma bisa hari Senin–Rabu. Kalau kelewat, jatah minggu ini hangus — coba lagi Senin depan.",
        });
      }
      if (jumlah === "kurang-hadir") {
        const sudah = hitungHadirMingguIni(absensiUser);
        return res.status(400).json({
          error: `Minimal hadir ${MIN_HADIR_UNTUK_KLAIM_GAJI} hari minggu ini buat bisa klaim gaji (baru ${sudah}/${MIN_HADIR_UNTUK_KLAIM_GAJI} hari).`,
        });
      }
      if (jumlah === null) {
        return res.status(400).json({ error: "Gaji minggu ini sudah kamu klaim. Coba lagi minggu depan." });
      }

      await kvStore.setUsers(users);
      await notifyKlaimGaji(target, jumlah);

      return res.json({ ok: true, jumlah });
    }

    return res.status(400).json({ error: "Aksi tidak dikenal." });
  }

  const absensiAllUser = (await kvStore.getAbsensi()).filter((a) => a.userId === user.id);
  const sanitized = sanitizeUser(user);
  sanitized.gaji = {
    tabel: TABEL_GAJI,
    gajiSaya: getGajiPangkat(user.pangkat),
    sudahKlaimMingguIni: sudahKlaimMingguIni(user),
    bisaKlaimHariIni: bisaKlaimHariIni(),
    minHadir: MIN_HADIR_UNTUK_KLAIM_GAJI,
    hadirMingguIni: hitungHadirMingguIni(absensiAllUser),
    riwayat: user.riwayatGaji || [],
  };

  const arrestsAllUser = (await kvStore.getArrests()).filter((a) => a.dibuatOlehUserId === user.id);
  const progresPromosi = hitungProgresMingguIni(absensiAllUser, arrestsAllUser);
  const promosiAll = await kvStore.getPromosi();
  const mingguIni = getMondayISO();
  const pengajuanMingguIni = promosiAll
    .filter((p) => p.userId === user.id && p.minggu === mingguIni)
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal))[0] || null;

  sanitized.promosi = {
    targetArrest: ARREST_TARGET_MINGGUAN,
    targetJam: JAM_TARGET_MINGGUAN,
    arrestMingguIni: progresPromosi.jumlahArrest,
    jamMingguIni: Math.round(progresPromosi.jamDuty * 10) / 10,
    pangkatTarget: getNextPangkat(user.pangkat),
    eligible: cekEligible(progresPromosi),
    pengajuanMingguIni,
  };

  res.json({ user: sanitized, pangkatList: PANGKAT_LIST });
};
