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
// Siapa pun yang login WAJIB punya minimal satu role dari daftar ini,
// kalau tidak, login ditolak.

const RANKS = [
  { nama: "Broad of police Commissioners", roleId: "", gaji: 6000000, hc: true },
  { nama: "Chief of Police",               roleId: "", gaji: 5000000, hc: true },
  { nama: "Assistant Chief",               roleId: "", gaji: 4000000, hc: true },
  { nama: "Deputy Chief",                  roleId: "", gaji: 3100000, hc: true },
  { nama: "Commander",                     roleId: "", gaji: 2200000, hc: true },
  { nama: "Captain II",                    roleId: "", gaji: 1000000, hc: false },
  { nama: "Captain I",                     roleId: "", gaji: 950000,  hc: false },
  { nama: "Lieutenant II",                 roleId: "", gaji: 900000,  hc: false },
  { nama: "Lieutenant I",                  roleId: "", gaji: 850000,  hc: false },
  { nama: "Detective Supervisor",          roleId: "", gaji: 760000,  hc: false },
  { nama: "Sergeant II",                   roleId: "", gaji: 730000,  hc: false },
  { nama: "Sergeant I",                    roleId: "", gaji: 700000,  hc: false },
  { nama: "Prob. Sergeant",                roleId: "", gaji: 680000,  hc: false },
  { nama: "Detective III",                 roleId: "", gaji: 650000,  hc: false },
  { nama: "Detective II",                  roleId: "", gaji: 630000,  hc: false },
  { nama: "Detective I",                   roleId: "", gaji: 600000,  hc: false },
  { nama: "PO III+1",                      roleId: "", gaji: 580000,  hc: false },
  { nama: "PO III",                        roleId: "", gaji: 550000,  hc: false },
  { nama: "PO II",                         roleId: "", gaji: 530000,  hc: false },
  { nama: "PO I",                          roleId: "", gaji: 500000,  hc: false },
  { nama: "Prob. Police Officer",          roleId: "", gaji: 300000,  hc: false },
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

module.exports = { RANKS, PANGKAT_LIST, TABEL_GAJI, rankDariRoles, jumlahRankAktif };
