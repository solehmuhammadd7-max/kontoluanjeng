const DEFAULT_ROLE_ID = "1526826780525334539";

const HC_ROLE_ID_BAWAAN = "";
const HC_ROLE_ID = (process.env.DISCORD_ROLE_HC || HC_ROLE_ID_BAWAAN).trim();

const GOLONGAN = {
  pati: { label: "Perwira Tinggi", ket: "Jajaran pimpinan tertinggi kepolisian." },
  pamen: { label: "Perwira Menengah", ket: "Perwira pengendali satuan dan operasional." },
  pama: { label: "Perwira Pertama", ket: "Perwira pelaksana tingkat pertama." },
  detektif: { label: "Detective", ket: "Jalur penyelidikan dan reserse." },
  bintara: { label: "Bintara", ket: "Tulang punggung pelaksana tugas lapangan." },
  tamtama: { label: "Tamtama", ket: "Anggota dasar yang baru memulai karier." },
};

const RANKS = [
  { nama: "Kapolri",               roleId: "1463524642449784832", gaji: 7000000, gol: "pati", hc: true },
  { nama: "Jenderal Pol",          roleId: "1526826503038566440", gaji: 6000000, gol: "pati", hc: true },
  { nama: "Komjen Pol",            roleId: "1526826511665987695", gaji: 5000000, gol: "pati", hc: true },
  { nama: "Irjen Pol",             roleId: "1526826555760705577", gaji: 4000000, gol: "pati", hc: true },
  { nama: "Kombes Pol",            roleId: "1526826564539650078", gaji: 3000000, gol: "pamen", hc: false },
  { nama: "AKBP",                  roleId: "1526826573364199445", gaji: 2300000, gol: "pamen", hc: false },
  { nama: "Kompol",                roleId: "1526826538098491478", gaji: 2200000, gol: "pamen", hc: false },
  { nama: "AKP",                   roleId: "1526826613009027092", gaji: 2100000, gol: "pama", hc: false },
  { nama: "Iptu",                  roleId: "1526826625956577391", gaji: 2000000, gol: "pama", hc: false },
  { nama: "Ipda",                  roleId: "1526826652624228504", gaji: 1900000, gol: "pama", hc: false },
  { nama: "Detective Supervisor",  roleId: "1526826599964610597", gaji: 1800000, gol: "detektif", hc: false },
  { nama: "Detective",             roleId: "1526826696672673872", gaji: 1700000, gol: "detektif", hc: false },
  { nama: "Aiptu",                 roleId: "1566512339703038083", gaji: 1600000, gol: "bintara", hc: false },
  { nama: "Aipda",                 roleId: "1566511662767538296", gaji: 1500000, gol: "bintara", hc: false },
  { nama: "Bripka",                roleId: "1566511406264746094", gaji: 1400000, gol: "bintara", hc: false },
  { nama: "Brigpol",               roleId: "1526826705485037610", gaji: 1300000, gol: "bintara", hc: false },
  { nama: "Briptu",                roleId: "1566511309128867980", gaji: 1200000, gol: "bintara", hc: false },
  { nama: "Bripda",                roleId: "1566511003380879430", gaji: 1100000, gol: "bintara", hc: false },
  { nama: "Abrippol",              roleId: "1566510779640061983", gaji: 1000000, gol: "tamtama", hc: false },
  { nama: "Abriptu",               roleId: "1569758687319302155", gaji: 900000, gol: "tamtama", hc: false },
  { nama: "Abripda",               roleId: "1569758787600908360", gaji: 800000, gol: "tamtama", hc: false },
  { nama: "Bharaka",               roleId: "1526826745544704100", gaji: 700000, gol: "tamtama", hc: false },
  { nama: "Bharatu",               roleId: "1526826758371020892", gaji: 600000, gol: "tamtama", hc: false },
  { nama: "Bharada",               roleId: "1539463046223630367", gaji: 500000, gol: "tamtama", hc: false },
];

const PANGKAT_LIST = RANKS.map((r) => r.nama);
const TABEL_GAJI = Object.fromEntries(RANKS.map((r) => [r.nama, r.gaji]));
const idOk = (r) => /^\d{5,25}$/.test(String(r.roleId || "").trim());
const idHcOk = () => /^\d{5,25}$/.test(HC_ROLE_ID);

function punyaRoleHC(roleIds) {
  if (!idHcOk()) return false;
  return (Array.isArray(roleIds) ? roleIds : []).map(String).includes(HC_ROLE_ID);
}

function rankDariRoles(roleIds) {
  const punya = new Set((Array.isArray(roleIds) ? roleIds : []).map(String));
  const hit = RANKS.find((r) => idOk(r) && punya.has(String(r.roleId).trim()));
  if (!hit) return null;
  const hcRole = punyaRoleHC(roleIds);
  return { nama: hit.nama, hc: !!hit.hc || hcRole, hcRole };
}

function jumlahRankAktif() { return RANKS.filter(idOk).length; }

function infoRole(pangkat, isHighCommand, hcRole) {
  const r = RANKS.find((x) => x.nama === pangkat);
  const g = r && GOLONGAN[r.gol] ? { kode: r.gol, ...GOLONGAN[r.gol] } : null;
  const badges = [];
  if (isHighCommand) {
    badges.push({
      kode: "hc",
      label: "High Command",
      ket: hcRole
        ? "Diberikan lewat role High Command di Discord. Bisa memverifikasi laporan dan membuka Panel Rekap."
        : "Pangkat ini otomatis berhak memverifikasi laporan dan membuka Panel Rekap.",
    });
  }
  if (g) badges.push({ kode: "gol-" + g.kode, label: g.label, ket: g.ket });
  if (pangkat) badges.push({ kode: "pangkat", label: pangkat, ket: "Pangkat saat ini, mengikuti role Discord." });
  return {
    roleNama: pangkat || "-",
    golongan: g,
    highCommand: !!isHighCommand,
    hcSumber: isHighCommand ? (hcRole ? "role" : "pangkat") : null,
    badges,
  };
}

module.exports = {
  DEFAULT_ROLE_ID, HC_ROLE_ID, GOLONGAN, RANKS, PANGKAT_LIST, TABEL_GAJI,
  rankDariRoles, punyaRoleHC, jumlahRankAktif, infoRole,
};
