const { Redis } = require("@upstash/redis");
const { jakartaNow } = require("./waktu");

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN,
});

async function getUsers() { return (await redis.get("nexotis:users")) || []; }
async function setUsers(users) { await redis.set("nexotis:users", users); }
async function getAbsensi() { return (await redis.get("nexotis:absensi")) || []; }
async function setAbsensi(absensi) { await redis.set("nexotis:absensi", absensi); }
async function getArrests() { return (await redis.get("nexotis:arrests")) || []; }
async function setArrests(arrests) { await redis.set("nexotis:arrests", arrests); }

async function getPromosi() { return (await redis.get("nexotis:promosi")) || []; }
async function setPromosi(promosi) { await redis.set("nexotis:promosi", promosi); }

async function getIklan() { return (await redis.get("nexotis:iklan")) || []; }
async function setIklan(iklan) { await redis.set("nexotis:iklan", iklan); }

function getMondayISOLocal(d = jakartaNow()) {
  const day = d.getUTCDay() === 0 ? 7 : d.getUTCDay();
  const monday = new Date(d);
  monday.setUTCDate(d.getUTCDate() - (day - 1));
  return monday.toISOString().slice(0, 10);
}
async function getPeriodeMulai() {
  let mulai = await redis.get("nexotis:periodeMulai");
  if (!mulai) {
    mulai = getMondayISOLocal();
    await redis.set("nexotis:periodeMulai", mulai);
  }
  return mulai;
}
async function setPeriodeMulai(iso) { await redis.set("nexotis:periodeMulai", iso); }

async function getMusik() { return (await redis.get("nexotis:musik")) || { on: false, url: "", volume: 50, updatedAt: 0 }; }
async function setMusik(m) { await redis.set("nexotis:musik", m); }

module.exports = {
  getMusik, setMusik,
  getUsers, setUsers, getAbsensi, setAbsensi, getArrests, setArrests,
  getPeriodeMulai, setPeriodeMulai, getIklan, setIklan,
  getPromosi, setPromosi,
};
