// ====== KONFIGURASI RANK (SATU-SATUNYA TEMPAT YANG PERLU KAMU EDIT) ======
//
// Urutan: dari pangkat TERTINGGI (paling atas) ke TERENDAH (paling bawah).
// Kalau seseorang punya lebih dari satu role rank di Discord, yang dipakai
// adalah yang PALING ATAS di daftar ini.
//
//   nama   : nama pangkat yang tampil di website
//   roleId : ID role Discord untuk pangkat itu (angka 17-20 digit, string)
//   gaji   : gaji mingguan flat untuk pangkat itu
//   hc     : true = otomatis dapat akses High Command (Panel Rekap)
//
// Cara ambil Role ID: Discord > User Settings > Advanced > aktifkan
// "Developer Mode", lalu klik kanan role di Server Settings > Roles > "Copy Role ID".
//
// Mau tambah/hapus rank? Tinggal tambah/hapus satu baris di bawah.
// Rank yang roleId-nya masih kosong ("") dilewati — nggak error.
//
// Siapa pun yang login WAJIB punya role DEFAULT kepolisian (di bawah) DAN
// minimal satu role rank dari daftar ini, kalau tidak, login ditolak.

// Role dasar yang dimiliki semua anggota kepolisian.
const DEFAULT_ROLE_ID = "1526826780525334539";

const RANKS = [
  { nama: "Kapolri",               roleId: "1463524642449784832", gaji: 7000000, hc: true },
  { nama: "Jenderal Pol",          roleId: "1526826503038566440", gaji: 6000000, hc: true },
  { nama: "Komjen Pol",            roleId: "1526826511665987695", gaji: 5000000, hc: true },
  { nama: "Irjen Pol",             roleId: "1526826555760705577", gaji: 4000000, hc: true },
  { nama: "Kombes Pol",            roleId: "1526826564539650078", gaji: 3000000, hc: false },
  { nama: "AKBP",                  roleId: "1526826573364199445", gaji: 2300000, hc: false },
  { nama: "Kompol",                roleId: "1526826538098491478", gaji: 2200000, hc: false },
  { nama: "AKP",                   roleId: "1526826613009027092", gaji: 2100000, hc: false },
  { nama: "Iptu",                  roleId: "1526826625956577391", gaji: 2000000, hc: false },
  { nama: "Ipda",                  roleId: "1526826652624228504", gaji: 1900000, hc: false },
  { nama: "Detective Supervisor",  roleId: "1526826599964610597", gaji: 1800000, hc: false },
  { nama: "Detective",             roleId: "1526826696672673872", gaji: 1700000, hc: false },
  { nama: "Aiptu",                 roleId: "1566512339703038083", gaji: 1600000, hc: false },
  { nama: "Aipda",                 roleId: "1566511662767538296", gaji: 1500000, hc: false },
  { nama: "Bripka",                roleId: "1566511406264746094", gaji: 1400000, hc: false },
  { nama: "Brigpol",               roleId: "1526826705485037610", gaji: 1300000, hc: false },
  { nama: "Briptu",                roleId: "1566511309128867980", gaji: 1200000, hc: false },
  { nama: "Bripda",                roleId: "1566511003380879430", gaji: 1100000, hc: false },
  { nama: "Abrippol",              roleId: "1566510779640061983", gaji: 1000000, hc: false },
  { nama: "Abriptu",               roleId: "1569758687319302155", gaji: 900000, hc: false },
  { nama: "Abripda",               roleId: "1569758787600908360", gaji: 800000, hc: false },
  { nama: "Bharaka",               roleId: "1526826745544704100", gaji: 700000, hc: false },
  { nama: "Bharatu",               roleId: "1526826758371020892", gaji: 600000, hc: false },
  { nama: "Bharada",               roleId: "1539463046223630367", gaji: 500000, hc: false },
];

// ---------- turunan otomatis, jangan diedit ----------
const PANGKAT_LIST = RANKS.map((r) => r.nama);
const TABEL_GAJI = Object.fromEntries(RANKS.map((r) => [r.nama, r.gaji]));
const idOk = (r) => /^\d{5,25}$/.test(String(r.roleId || "").trim());

// Cari rank tertinggi dari daftar role Discord milik member.
// Return { nama, hc } atau null kalau member tidak punya role rank apa pun.
function rankDariRoles(roleIds) {
  const punya = new Set((Array.isArray(roleIds) ? roleIds : []).map(String));
  const hit = RANKS.find((r) => idOk(r) && punya.has(String(r.roleId).trim()));
  return hit ? { nama: hit.nama, hc: !!hit.hc } : null;
}

// Berapa rank yang roleId-nya sudah diisi (buat cek konfigurasi).
function jumlahRankAktif() { return RANKS.filter(idOk).length; }

module.exports = { DEFAULT_ROLE_ID, RANKS, PANGKAT_LIST, TABEL_GAJI, rankDariRoles, jumlahRankAktif };
