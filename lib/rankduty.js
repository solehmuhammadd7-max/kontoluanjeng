const { jakartaNow, jakartaTodayISO } = require("./waktu");

const JAM_RANK_PERTAMA = 30;
const TAMBAHAN_JAM_PER_RANK = 10;

function targetJamUntukRankBerikut(rankSekarang) {
  return JAM_RANK_PERTAMA + rankSekarang * TAMBAHAN_JAM_PER_RANK;
}

function addDaysISO(iso, n) {
  const d = new Date(iso + "T00:00:00.000Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function seninDariTanggal(iso) {
  const d = new Date(iso + "T00:00:00.000Z");
  const day = d.getUTCDay() === 0 ? 7 : d.getUTCDay();
  return addDaysISO(iso, -(day - 1));
}

function periodeBulanIni(hariIni = jakartaTodayISO()) {
  const awal = hariIni.slice(0, 8) + "01";
  const d = new Date(awal + "T00:00:00.000Z");
  d.setUTCMonth(d.getUTCMonth() + 1);
  d.setUTCDate(0);
  return { awal, akhir: d.toISOString().slice(0, 10), bulan: hariIni.slice(0, 7) };
}

const NAMA_BULAN = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];
function labelBulan(bulanIso) {
  const [th, bl] = bulanIso.split("-");
  return `${NAMA_BULAN[Number(bl) - 1]} ${th}`;
}

function jendelaMingguan(awalBulan, akhirBulan) {
  const out = [];
  let cursor = awalBulan;
  while (cursor <= akhirBulan) {
    const senin = seninDariTanggal(cursor);
    const minggu = addDaysISO(senin, 6);
    out.push({
      senin,
      mulai: cursor,
      selesai: minggu > akhirBulan ? akhirBulan : minggu,
    });
    cursor = addDaysISO(minggu, 1);
  }
  return out;
}

function jamDutyDiterima(absensiUser, mulai, selesai) {
  let totalMenit = 0;
  (absensiUser || []).forEach((a) => {
    if (a.tipe !== "hadir" || a.status !== "diterima") return;
    if (!a.tanggal || a.tanggal < mulai || a.tanggal > selesai) return;
    if (!a.waktuMulai || !a.waktuSelesai) return;
    const [h1, m1] = a.waktuMulai.split(":").map(Number);
    const [h2, m2] = a.waktuSelesai.split(":").map(Number);
    let mins = (h2 * 60 + m2) - (h1 * 60 + m1);
    if (mins < 0) mins += 24 * 60;
    totalMenit += mins;
  });
  return totalMenit / 60;
}

const bulat1 = (n) => Math.round(n * 10) / 10;

function hitungRankDuty(absensiUser, hariIni = jakartaTodayISO()) {
  const { awal, akhir, bulan } = periodeBulanIni(hariIni);
  const jendela = jendelaMingguan(awal, akhir);

  let rank = 0;
  const riwayat = [];
  let mingguBerjalan = null;

  jendela.forEach((w, i) => {
    const jam = jamDutyDiterima(absensiUser, w.mulai, w.selesai);
    const target = targetJamUntukRankBerikut(rank);
    const tercapai = jam >= target;
    const belumMulai = w.mulai > hariIni;
    const sedangBerjalan = !belumMulai && w.selesai >= hariIni;

    if (tercapai) rank += 1;

    const info = {
      ke: i + 1,
      mulai: w.mulai,
      selesai: w.selesai,
      jam: bulat1(jam),
      target,
      status: belumMulai ? "belum-mulai" : tercapai ? "tercapai" : sedangBerjalan ? "berjalan" : "gagal",
    };
    riwayat.push(info);
    if (sedangBerjalan) mingguBerjalan = info;
  });

  const targetBerikut = targetJamUntukRankBerikut(rank);
  const jamMingguIni = mingguBerjalan ? mingguBerjalan.jam : 0;

  return {
    bulan,
    labelBulan: labelBulan(bulan),
    periodeAwal: awal,
    periodeAkhir: akhir,
    rank,

    targetJam: targetBerikut,
    jamMingguIni,
    sisaJam: bulat1(Math.max(0, targetBerikut - jamMingguIni)),
    mingguIniTercapai: mingguBerjalan ? mingguBerjalan.status === "tercapai" : false,
    mingguIni: mingguBerjalan,
    riwayat,
    jamRankPertama: JAM_RANK_PERTAMA,
    tambahanPerRank: TAMBAHAN_JAM_PER_RANK,
  };
}

module.exports = {
  JAM_RANK_PERTAMA,
  TAMBAHAN_JAM_PER_RANK,
  targetJamUntukRankBerikut,
  periodeBulanIni,
  jendelaMingguan,
  hitungRankDuty,
};
