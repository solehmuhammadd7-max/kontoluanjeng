const DEFAULT_ROLE_ID = "1563610056459690115";

const HC_ROLE_ID_BAWAAN = "1560124046396497950";
const HC_ROLE_ID_BAWAAN = "1560123733702877275";
const HC_ROLE_ID = (process.env.DISCORD_ROLE_HC || HC_ROLE_ID_BAWAAN).trim();

const GOLONGAN = {
  high: { label: "High Command", ket: "Jajaran pimpinan tertinggi kepolisian." },
  command: { label: "Command Staff", ket: "Perwira pengendali satuan dan operasional." },
  supervisor: { label: "Supervisor", ket: "Pengawas dan pemimpin tim di lapangan." },
  detektif: { label: "Detective", ket: "Jalur penyelidikan dan reserse." },
  officer: { label: "Police Officer", ket: "Anggota pelaksana tugas lapangan." },
};

const RANKS = [
  { nama: "Chief Of Police", roleId: "1576481582166974605", gaji: 7000000, gol: "high", hc: true },
  { nama: "Assistant Chief", roleId: "1559132116082491473", gaji: 6000000, gol: "high", hc: true },
  { nama: "Deputy Chief Of Police", roleId: "1560124135336575086", gaji: 5000000, gol: "high", hc: true },
  { nama: "Commander", roleId: "1560124086489850018", gaji: 4000000, gol: "high", hc: true },
  { nama: "Captain III", roleId: "1560123995972575242", gaji: 3000000, gol: "command", hc: false },
  { nama: "Captain II", roleId: "1577004431319507064", gaji: 2600000, gol: "command", hc: false },
  { nama: "Captain I", roleId: "1560123953211772978", gaji: 2300000, gol: "command", hc: false },
  { nama: "Lieutenant III", roleId: "1563611063184789714", gaji: 2100000, gol: "supervisor", hc: false },
  { nama: "Lieutenant II", roleId: "1577004193040965863", gaji: 2000000, gol: "supervisor", hc: false },
  { nama: "Lieutenant I", roleId: "1560123806675247106", gaji: 1900000, gol: "supervisor", hc: false },
  { nama: "Sergeant II", roleId: "1560123412922237029", gaji: 1800000, gol: "supervisor", hc: false },
  { nama: "Sergeant I", roleId: "1560123576802082956", gaji: 1700000, gol: "supervisor", hc: false },
  { nama: "Detective Supervisor", roleId: "1576622936939303163", gaji: 1600000, gol: "detektif", hc: false },
  { nama: "Detective III", roleId: "1560123332823748638", gaji: 1500000, gol: "detektif", hc: false },
  { nama: "Detective II", roleId: "1563610842857996318", gaji: 1400000, gol: "detektif", hc: false },
  { nama: "Detective I", roleId: "1560123005785350154", gaji: 1300000, gol: "detektif", hc: false },
  { nama: "Police Officer III+ / SLO", roleId: "1560122163481280552", gaji: 1200000, gol: "officer", hc: false },
  { nama: "Police Officer III", roleId: "1560122090038890617", gaji: 1100000, gol: "officer", hc: false },
  { nama: "Police Officer II", roleId: "1560120218750160996", gaji: 1000000, gol: "officer", hc: false },
  { nama: "Police Officer I", roleId: "1560119589248041040", gaji: 900000, gol: "officer", hc: false },
  { nama: "Prob. Police Officer", roleId: "1563610217835663370", gaji: 800000, gol: "officer", hc: false },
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
