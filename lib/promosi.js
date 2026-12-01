const { jakartaNow, jakartaDateFromISO } = require("./waktu");

const { PANGKAT_LIST } = require("./pangkat");

const ARREST_TARGET_MINGGUAN = 5;
const JAM_TARGET_MINGGUAN = 30;

function getMondayISO(d = jakartaNow()) {
  const day = d.getUTCDay() === 0 ? 7 : d.getUTCDay();
  const monday = new Date(d);
  monday.setUTCDate(d.getUTCDate() - (day - 1));
  return monday.toISOString().slice(0, 10);
}
function getSundayISO(mondayIso) {
  const d = new Date(mondayIso + "T00:00:00.000Z");
  d.setUTCDate(d.getUTCDate() + 6);
  return d.toISOString().slice(0, 10);
}

function getNextPangkat(pangkatSekarang) {
  const idx = PANGKAT_LIST.indexOf(pangkatSekarang);
  if (idx <= 0) return null;
  return PANGKAT_LIST[idx - 1];
}

function hitungProgresMingguIni(absensiUser, arrestsUser) {
  const senin = getMondayISO();
  const minggu = getSundayISO(senin);

  let totalMenit = 0;
  (absensiUser || []).forEach((a) => {
    if (a.tipe !== "hadir" || a.status !== "diterima") return;
    if (!a.tanggal || a.tanggal < senin || a.tanggal > minggu) return;
    if (!a.waktuMulai || !a.waktuSelesai) return;
    const [h1, m1] = a.waktuMulai.split(":").map(Number);
    const [h2, m2] = a.waktuSelesai.split(":").map(Number);
    let mins = (h2 * 60 + m2) - (h1 * 60 + m1);
    if (mins < 0) mins += 24 * 60;
    totalMenit += mins;
  });

  const jumlahArrest = (arrestsUser || []).filter((a) => {
    if (!a.tanggal) return false;
    const tgl = jakartaDateFromISO(a.tanggal);
    return tgl >= senin && tgl <= minggu;
  }).length;

  return { jamDuty: totalMenit / 60, jumlahArrest, minggu: senin };
}

function cekEligible(progres) {
  return progres.jamDuty >= JAM_TARGET_MINGGUAN && progres.jumlahArrest >= ARREST_TARGET_MINGGUAN;
}

module.exports = {
  PANGKAT_LIST,
  ARREST_TARGET_MINGGUAN,
  JAM_TARGET_MINGGUAN,
  getNextPangkat,
  getMondayISO,
  hitungProgresMingguIni,
  cekEligible,
};
