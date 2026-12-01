const { TABEL_GAJI } = require("./pangkat");

const { jakartaNow } = require("./waktu");

const MIN_HADIR_UNTUK_KLAIM_GAJI = 2;

function getGajiPangkat(pangkat) {
  return TABEL_GAJI[pangkat] || 0;
}

function getMondayISO(d = jakartaNow()) {
  const day = d.getUTCDay() === 0 ? 7 : d.getUTCDay();
  const monday = new Date(d);
  monday.setUTCDate(d.getUTCDate() - (day - 1));
  return monday.toISOString().slice(0, 10);
}

function sudahKlaimMingguIni(user) {
  return user.gajiKlaimMinggu === getMondayISO();
}

function bisaKlaimHariIni(d = jakartaNow()) {
  const day = d.getUTCDay();
  return day >= 1 && day <= 3;
}

function tambahHari(isoDate, delta) {
  const d = new Date(isoDate + "T00:00:00.000Z");
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

function hitungHadirMingguIni(absensiUser) {
  const seninMingguIni = getMondayISO();
  const seninMingguLalu = tambahHari(seninMingguIni, -7);
  const mingguMingguLalu = tambahHari(seninMingguIni, -1);
  const hari = new Set();
  (absensiUser || []).forEach((a) => {
    if (a.tipe === "hadir" && a.status === "diterima" && a.tanggal >= seninMingguLalu && a.tanggal <= mingguMingguLalu) {
      hari.add(a.tanggal);
    }
  });
  return hari.size;
}

function klaimGaji(user, absensiUser = []) {
  if (!bisaKlaimHariIni()) return "diluar-jadwal";
  if (sudahKlaimMingguIni(user)) return null;
  if (hitungHadirMingguIni(absensiUser) < MIN_HADIR_UNTUK_KLAIM_GAJI) return "kurang-hadir";

  const jumlah = getGajiPangkat(user.pangkat);
  const minggu = getMondayISO();
  user.gajiKlaimMinggu = minggu;
  user.riwayatGaji = user.riwayatGaji || [];
  user.riwayatGaji.unshift({ minggu, jumlah, tanggal: new Date().toISOString() });
  user.riwayatGaji = user.riwayatGaji.slice(0, 12);
  return jumlah;
}

module.exports = {
  TABEL_GAJI, getGajiPangkat, getMondayISO, sudahKlaimMingguIni, bisaKlaimHariIni,
  MIN_HADIR_UNTUK_KLAIM_GAJI, hitungHadirMingguIni, klaimGaji,
};
