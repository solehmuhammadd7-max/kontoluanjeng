const LOGO_URL = "https://i.imgur.com/LqH5Ain.png";

const LOGO_FALLBACK_SVG = '<svg class="logo-svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6z"/><path d="M12 8.2l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3-2.4 1.3.5-2.6-1.9-1.8 2.6-.4z" fill="currentColor" stroke="none"/></svg>';
const LOGO_SVG = LOGO_URL
  ? `<img class="logo-img" src="${LOGO_URL}" alt="Logo LSPD" referrerpolicy="no-referrer" onerror="this.outerHTML=LOGO_FALLBACK_SVG">`
  : LOGO_FALLBACK_SVG;

document.querySelectorAll("[data-logo]").forEach((el) => { el.innerHTML = LOGO_SVG; });
if (LOGO_URL) {
  let ic = document.querySelector('link[rel="icon"]');
  if (!ic) { ic = document.createElement("link"); ic.rel = "icon"; document.head.appendChild(ic); }
  ic.href = LOGO_URL;
}

async function api(path, options = {}) {
  const res = await fetch(path, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  let data = null;
  try { data = await res.json(); } catch (e) {  }
  if (!res.ok) throw new Error((data && data.error) || `Terjadi kesalahan (${res.status})`);
  return data;
}

let PANGKAT_LIST = [];
const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function formatTanggal(iso) {
  return new Date(iso + "T00:00:00").toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
}

function toISO(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function getWeekDates() {
  const today = new Date();
  const day = today.getDay() === 0 ? 7 : today.getDay();
  const monday = new Date(today); monday.setDate(today.getDate() - (day - 1));
  const out = [];
  for (let i = 0; i < 7; i++) { const d = new Date(monday); d.setDate(monday.getDate() + i); out.push(toISO(d)); }
  return out;
}
function eachDateInRange(startIso, endIso) {
  if (!startIso || !endIso) return [];
  const out = []; let d = new Date(startIso + "T00:00:00"); const end = new Date(endIso + "T00:00:00");
  while (d <= end) { out.push(toISO(d)); d.setDate(d.getDate() + 1); }
  return out;
}
function isWeekday(iso) { const wd = new Date(iso + "T00:00:00").getDay(); return wd >= 1 && wd <= 5; }
function diffMinutes(mulai, selesai) {
  const [h1, m1] = mulai.split(":").map(Number);
  const [h2, m2] = selesai.split(":").map(Number);
  let mins = (h2 * 60 + m2) - (h1 * 60 + m1);
  if (mins < 0) mins += 24 * 60;
  return mins;
}

function calcStatsFromRecords(records, mulaiIso) {
  const todayStr = toISO(new Date());
  const mulai = mulaiIso || todayStr;
  const rangeDates = eachDateInRange(mulai, todayStr);
  const rangeSet = new Set(rangeDates);
  const hadirDays = new Set(), izinDays = new Set(), cutiDays = new Set();
  let totalMinutes = 0;

  records.forEach((a) => {
    if (a.status !== "diterima") return;
    if (a.tipe === "hadir" && rangeSet.has(a.tanggal)) {
      hadirDays.add(a.tanggal);
      if (a.waktuMulai && a.waktuSelesai) totalMinutes += diffMinutes(a.waktuMulai, a.waktuSelesai);
    } else if (a.tipe === "izin" && rangeSet.has(a.tanggal)) {
      izinDays.add(a.tanggal);
    } else if (a.tipe === "cuti") {
      eachDateInRange(a.cutiMulai, a.cutiSelesai).forEach((d) => { if (rangeSet.has(d)) cutiDays.add(d); });
    }
  });

  const elapsedWeekdays = rangeDates.filter((d) => d <= todayStr && isWeekday(d));
  let alpa = 0;
  elapsedWeekdays.forEach((d) => { if (!hadirDays.has(d) && !izinDays.has(d) && !cutiDays.has(d)) alpa++; });

  const totalJam = totalMinutes / 60;
  return { totalJam, hadir: hadirDays.size, izin: izinDays.size, cuti: cutiDays.size, alpa };
}

function effectiveMulai(periodeMulai, bergabung) {
  if (bergabung && bergabung > periodeMulai) return bergabung;
  return periodeMulai;
}

const MARQUEE_TEXT = "Selamat datang di Website LSPD roleplaying, Tolong ketika ingin laporan arrest record atau duty, dll.. isi yang benar ya temen-temen..";

const NAV_ICONS = {
  dashboard: '<path d="M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z"/>',
  gaji: '<rect x="2" y="6" width="20" height="13" rx="2"/><path d="M2 10h20M16 14.5h2"/>',
  rekap: '<path d="M12 3l8 3v6c0 4.5-3.2 8-8 9.5C7.2 20 4 16.5 4 12V6z"/><path d="M9 12l2 2 4-4"/>',
  undang: '<path d="M12 3v18M5 7h14M5 7l-3 7a3.5 3.5 0 0 0 6 0zM19 7l-3 7a3.5 3.5 0 0 0 6 0zM8 21h8"/>',
  arrest: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  struktur: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14.2c2.4.2 4.5 2.2 4.5 5.3"/>',
  profil: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-3.9 3.1-7 7-7s7 3.1 7 7"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
};
const navIcon = (k) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${NAV_ICONS[k] || ""}</svg>`;

function renderNavbar(activePage, user) {
  const mount = document.getElementById("navbar-mount");
  if (!mount) return;
  const nama = user.namaKarakter || user.username;
  const initials = String(nama).trim().slice(0, 2).toUpperCase();

  const item = (href, label, page, icon) => activePage === page
    ? `<span class="sb-item active" aria-current="page">${navIcon(icon)}<span>${label}</span></span>`
    : `<a class="sb-item" href="${href}">${navIcon(icon)}<span>${label}</span></a>`;

  const menuUtama = [
    item("dashboard.html", "Dashboard", "dashboard", "dashboard"),
    item("gaji.html", "Gaji", "gaji", "gaji"),
    item("arrest-record.html", "Arrest Record", "arrest-record", "arrest"),
    item("undang-undang.html", "Undang-Undang", "undang-undang", "undang"),
    item("struktur.html", "Struktur Anggota", "struktur", "struktur"),
  ].join("");
  const menuHC = user.isHighCommand
    ? `<div class="sb-label">High Command</div>${item("rekap.html", "Panel Rekap", "rekap", "rekap")}`
    : "";

  mount.innerHTML = `
    <div class="sb-backdrop" id="sb-backdrop"></div>
    <aside class="sidebar" id="sidebar" aria-label="Menu utama">
      <div class="sb-brand">
        <span class="flag">${LOGO_SVG}</span>
        <div class="sb-brand-text"><b>LSPD</b><small>Los Santos PD</small></div>
      </div>

      <div class="sb-user">
        <div class="avatar" id="sb-avatar">${user.avatar ? "" : esc(initials)}</div>
        <div class="sb-user-info">
          <div class="name" title="${esc(nama)}">${esc(nama)}</div>
          <div class="rank">${esc((user.info && user.info.roleNama) || user.pangkat || "-")}</div>
          <div class="sb-chips">${badgeHtml(user.info, ["pangkat"])}</div>
        </div>
      </div>

      <nav class="sb-nav">
        <div class="sb-label">Menu</div>
        ${menuUtama}
        ${menuHC}
      </nav>

      <div class="sb-foot">
        <button type="button" class="sb-item" id="menu-pengaturan-profil">${navIcon("profil")}<span>Pengaturan Profil</span></button>
        <button type="button" class="sb-item danger" id="menu-logout">${navIcon("logout")}<span>Keluar</span></button>
      </div>
    </aside>

    <header class="topbar">
      <button type="button" class="topbar-btn" id="sb-open" aria-label="Buka menu">${navIcon("menu")}</button>
      <div class="topbar-brand"><span class="flag">${LOGO_SVG}</span><b>LSPD</b></div>
      <div class="avatar topbar-ava" id="tb-avatar">${user.avatar ? "" : esc(initials)}</div>
    </header>

    <div class="marquee-bar">
      <div class="marquee-track">
        <span class="marquee-text">${esc(MARQUEE_TEXT)}</span>
        <span class="marquee-text">${esc(MARQUEE_TEXT)}</span>
      </div>
    </div>`;

  document.body.classList.add("has-sb");
  if (user.avatar) {
    ["sb-avatar", "tb-avatar"].forEach((id) => {
      const el = document.getElementById(id);
      el.style.backgroundImage = `url('${String(user.avatar).replace(/'/g, "%27")}')`;
      el.style.backgroundSize = "cover";
    });
  }

  const body = document.body;
  const closeSb = () => body.classList.remove("sb-open");
  document.getElementById("sb-open").addEventListener("click", () => body.classList.toggle("sb-open"));
  document.getElementById("sb-backdrop").addEventListener("click", closeSb);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSb(); });

  document.getElementById("menu-logout").addEventListener("click", async () => {
    try { await api("/api/logout", { method: "POST" }); } catch (e) {  }
    window.location.href = "index.html";
  });
  document.getElementById("menu-pengaturan-profil").addEventListener("click", () => {
    closeSb();
    openProfileSettingsModal(user);
  });
}

function kompresGambar(file, lebar, tinggi, batasKB, kualitas) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const rasio = lebar / tinggi;
      let sw = img.width, sh = img.width / rasio;
      if (sh > img.height) { sh = img.height; sw = img.height * rasio; }
      const sx = (img.width - sw) / 2;
      const sy = (img.height - sh) / 2;
      const skala = Math.min(1, lebar / sw);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(sw * skala);
      canvas.height = Math.round(sh * skala);
      canvas.getContext("2d").drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(objectUrl);
      let q = kualitas || 0.75;
      let data = canvas.toDataURL("image/jpeg", q);
      while (data.length * 0.75 > batasKB * 1024 && q > 0.3) {
        q -= 0.1;
        data = canvas.toDataURL("image/jpeg", q);
      }
      if (data.length * 0.75 > batasKB * 1024 * 1.1) return reject(new Error("Gambar terlalu besar, pilih yang lebih kecil."));
      resolve(data);
    };
    img.onerror = () => { URL.revokeObjectURL(objectUrl); reject(new Error("Gagal memuat gambar.")); };
    img.src = objectUrl;
  });
}
const compressAvatarFile = (file) => kompresGambar(file, 480, 480, 400, 0.75);

function badgeHtml(info, sembunyi) {
  if (!info || !Array.isArray(info.badges)) return "";
  const skip = sembunyi || [];
  return info.badges
    .filter((b) => !skip.includes(String(b.kode).split("-")[0]))
    .map((b) => `<span class="bdg bdg-${esc(String(b.kode).split("-")[0])}" title="${esc(b.ket)}">${esc(b.label)}</span>`)
    .join("");
}

function openProfileSettingsModal(user) {
  const old = document.getElementById("profile-settings-modal");
  if (old) old.remove();

  const info = user.info || {};
  const awal = user.tema && user.tema.v === 2 && user.tema.preset ? user.tema : Tema.baca();
  let tema = { preset: awal.preset, aksen: awal.aksen, latar: awal.latar, sisi: awal.sisi };
  const dasar = Tema.PRESET[tema.preset] || Tema.PRESET[Tema.BAWAAN];
  tema.aksen = tema.aksen || dasar.aksen;
  tema.latar = tema.latar || dasar.latar;
  tema.sisi = tema.sisi || dasar.sisi;
  let avatarBaru, bannerBaru, temaBerubah = false;
  const pref = Tema.pref();

  const modal = document.createElement("div");
  modal.id = "profile-settings-modal";
  modal.className = "modal-overlay";

  const presetBtn = Object.keys(Tema.PRESET).map((k) => {
    const p = Tema.PRESET[k];
    return `<button type="button" class="tm-pr" data-preset="${k}"><span class="tm-sw"><i style="background:${p.latar}"></i><i style="background:${p.aksen}"></i><i style="background:${p.sisi}"></i></span><span>${esc(p.nama)}</span></button>`;
  }).join("") + `<button type="button" class="tm-pr" data-preset="custom"><span class="tm-sw tm-sw-x"><i></i><i></i><i></i></span><span>Sendiri</span></button>`;

  const badgeList = (info.badges || []).map((b) =>
    `<li><span class="bdg bdg-${esc(String(b.kode).split("-")[0])}">${esc(b.label)}</span><p>${esc(b.ket)}</p></li>`).join("");
  const hcTeks = info.highCommand
    ? (info.hcSumber === "role" ? "Ya, lewat role High Command" : "Ya, dari pangkat")
    : "Tidak";

  const toggle = (id, judul, ket, nyala) =>
    `<label class="sw"><span><b>${judul}</b><small>${ket}</small></span><input type="checkbox" id="${id}" ${nyala ? "checked" : ""}><span class="knob"></span></label>`;

  modal.innerHTML = `
    <div class="modal-box set-box" role="dialog" aria-label="Pengaturan">
      <div class="set-head"><h2>Pengaturan</h2><button type="button" class="set-x" id="ps-x" aria-label="Tutup">&times;</button></div>
      <div class="set-tabs" role="tablist">
        <button type="button" class="on" data-tab="profil">Profil</button>
        <button type="button" data-tab="tampilan">Tampilan</button>
        <button type="button" data-tab="role">Role &amp; Badge</button>
        <button type="button" data-tab="perangkat">Perangkat</button>
      </div>

      <div class="set-pane" data-pane="profil">
        <div class="pf-cover" id="ps-banner" title="Klik untuk ganti banner"><span>Ganti banner</span></div>
        <div class="pf-ava-row">
          <div class="avatar-upload-circle pf-ava" id="ps-avatar-circle" title="Klik untuk ganti foto">Foto</div>
          <div class="pf-ava-btn">
            <button type="button" class="btn-link" id="ps-avatar-remove">Hapus foto</button>
            <button type="button" class="btn-link" id="ps-banner-remove">Hapus banner</button>
          </div>
        </div>
        <input type="file" id="ps-avatar-input" accept="image/*" hidden>
        <input type="file" id="ps-banner-input" accept="image/*" hidden>
        <div class="form-group"><label for="ps-nama">Nama karakter</label><input type="text" id="ps-nama" maxlength="100" placeholder="nama karakter kamu"></div>
        <div class="form-group"><label for="ps-bio">Bio</label><textarea id="ps-bio" maxlength="300" placeholder="cerita singkat tentang karakter kamu" style="min-height:84px"></textarea><div class="counter" id="ps-count">0/300</div></div>
        <div class="note">Akun Discord: <b>@${esc(user.username)}</b>${user.discordId ? ` &middot; <a class="tautan" href="https://discord.com/users/${esc(user.discordId)}" target="_blank" rel="noopener">buka di Discord</a>` : ""}<br>Bio dan foto akun Discord diubah lewat aplikasi Discord. Bio di sini hanya tampil di website.</div>
      </div>

      <div class="set-pane" data-pane="tampilan" hidden>
        <div class="set-judul">Tema warna</div>
        <div class="tm-grid">${presetBtn}</div>
        <div class="tm-custom" id="tm-custom" hidden>
          <label>Aksen<input type="color" id="tm-aksen"></label>
          <label>Latar<input type="color" id="tm-latar"></label>
          <label>Sidebar<input type="color" id="tm-sisi"></label>
        </div>
        <div class="note">Warna lain (kartu, teks, garis) dihitung otomatis dari tiga warna itu, jadi latar gelap pun tetap terbaca. Tema tersimpan di akunmu dan ikut ke perangkat lain.</div>
      </div>

      <div class="set-pane" data-pane="role" hidden>
        <dl class="rl">
          <div><dt>Nama role</dt><dd>${esc(info.roleNama || user.pangkat || "-")}</dd></div>
          <div><dt>Golongan</dt><dd>${esc(info.golongan ? info.golongan.label : "-")}</dd></div>
          <div><dt>High Command</dt><dd>${hcTeks}</dd></div>
        </dl>
        <div class="set-judul">Badge kamu</div>
        <ul class="rl-badges">${badgeList || '<li><p>Belum ada badge.</p></li>'}</ul>
        <div class="note">Pangkat dan badge mengikuti role Discord kamu dan diperbarui setiap kali login.</div>
      </div>

      <div class="set-pane" data-pane="perangkat" hidden>
        <div class="set-judul">Berlaku di perangkat ini</div>
        <div class="sw-list">
          ${toggle("pf-musik", "Musik latar", "Lagu tahun baru di latar halaman.", pref.musik)}
          ${toggle("pf-countdown", "Hitung mundur Tahun Baru", "Kotak waktu di pojok kiri bawah.", pref.countdown)}
          ${toggle("pf-detik", "Tampilkan detik", "Matikan kalau cuma mau lihat hari, jam, menit.", pref.detik)}
          ${toggle("pf-hias", "Lampu dan salju", "Hiasan Natal di atas halaman.", pref.hias)}
        </div>
      </div>

      <div class="set-foot">
        <div class="error-msg" id="ps-error"></div>
        <div class="okmsg" id="ps-success" style="display:none">Tersimpan.</div>
        <div class="set-btn"><button type="button" class="btn btn-secondary" id="ps-cancel">Tutup</button><button type="button" class="btn btn-primary" id="ps-save">Simpan</button></div>
      </div>
    </div>`;
  document.body.appendChild(modal);
  modal.classList.add("open");
  const q = (s) => modal.querySelector(s);

  const tutup = () => { Tema.terapkan(Tema.baca()); modal.remove(); };
  q("#ps-x").addEventListener("click", tutup);
  q("#ps-cancel").addEventListener("click", tutup);
  modal.addEventListener("mousedown", (e) => { if (e.target === modal) tutup(); });

  modal.querySelectorAll(".set-tabs button").forEach((b) => b.addEventListener("click", () => {
    modal.querySelectorAll(".set-tabs button").forEach((x) => x.classList.toggle("on", x === b));
    modal.querySelectorAll(".set-pane").forEach((p) => { p.hidden = p.dataset.pane !== b.dataset.tab; });
  }));

  const nama = q("#ps-nama"), bio = q("#ps-bio"), hitung = q("#ps-count");
  nama.value = user.namaKarakter || "";
  bio.value = user.bio || "";
  const upCount = () => { hitung.textContent = `${bio.value.length}/300`; };
  bio.addEventListener("input", upCount); upCount();

  const cover = q("#ps-banner"), lingkar = q("#ps-avatar-circle");
  const gambar = (elm, src) => {
    elm.style.backgroundImage = src ? `url('${String(src).replace(/'/g, "%27")}')` : "";
    elm.classList.toggle("ada", !!src);
  };
  gambar(cover, user.banner);
  gambar(lingkar, user.avatar);
  if (user.avatar) lingkar.textContent = "";
  const refreshHapus = () => {
    q("#ps-avatar-remove").style.display = (adaAvatar() ? "inline-block" : "none");
    q("#ps-banner-remove").style.display = (adaBanner() ? "inline-block" : "none");
  };
  const adaAvatar = () => (avatarBaru === undefined ? !!user.avatar : avatarBaru !== null);
  const adaBanner = () => (bannerBaru === undefined ? !!user.banner : bannerBaru !== null);
  refreshHapus();

  const pilih = (input, buat) => input.addEventListener("change", async (e) => {
    const f = e.target.files[0];
    input.value = "";
    if (!f) return;
    q("#ps-error").textContent = "";
    try { await buat(f); } catch (err) { q("#ps-error").textContent = err.message; }
  });
  cover.addEventListener("click", () => q("#ps-banner-input").click());
  lingkar.addEventListener("click", () => q("#ps-avatar-input").click());
  pilih(q("#ps-banner-input"), async (f) => {
    bannerBaru = await kompresGambar(f, 720, 240, 110, 0.7);
    gambar(cover, bannerBaru); refreshHapus();
  });
  pilih(q("#ps-avatar-input"), async (f) => {
    avatarBaru = await compressAvatarFile(f);
    gambar(lingkar, avatarBaru); lingkar.textContent = ""; refreshHapus();
  });
  q("#ps-banner-remove").addEventListener("click", () => { bannerBaru = null; gambar(cover, null); refreshHapus(); });
  q("#ps-avatar-remove").addEventListener("click", () => { avatarBaru = null; gambar(lingkar, null); lingkar.textContent = "Foto"; refreshHapus(); });

  const kotakCustom = q("#tm-custom");
  const tandai = () => {
    modal.querySelectorAll(".tm-pr").forEach((b) => b.classList.toggle("on", b.dataset.preset === tema.preset));
    kotakCustom.hidden = tema.preset !== "custom";
    q("#tm-aksen").value = tema.aksen;
    q("#tm-latar").value = tema.latar;
    q("#tm-sisi").value = tema.sisi;
  };
  const pratinjau = () => Tema.terapkan(tema.preset === "custom" ? tema : { preset: tema.preset });
  modal.querySelectorAll(".tm-pr").forEach((b) => b.addEventListener("click", () => {
    const k = b.dataset.preset;
    if (k === "custom") {
      const p = Tema.PRESET[tema.preset];
      if (p) { tema.aksen = p.aksen; tema.latar = p.latar; tema.sisi = p.sisi; }
    }
    tema.preset = k;
    temaBerubah = true;
    tandai(); pratinjau();
  }));
  [["#tm-aksen", "aksen"], ["#tm-latar", "latar"], ["#tm-sisi", "sisi"]].forEach(([s, k]) => {
    q(s).addEventListener("input", (e) => { tema[k] = e.target.value; tema.preset = "custom"; temaBerubah = true; tandai(); pratinjau(); });
  });
  tandai();

  const atur = (id, kunci) => q(id).addEventListener("change", (e) => {
    Tema.setPref({ [kunci]: e.target.checked });
    q("#pf-detik").disabled = !q("#pf-countdown").checked;
  });
  atur("#pf-musik", "musik"); atur("#pf-countdown", "countdown"); atur("#pf-detik", "detik"); atur("#pf-hias", "hias");
  q("#pf-detik").disabled = !pref.countdown;

  q("#ps-save").addEventListener("click", async () => {
    const err = q("#ps-error"), ok = q("#ps-success"), btn = q("#ps-save");
    err.textContent = ""; ok.style.display = "none";
    const body = { updateProfile: true, namaKarakter: nama.value.trim(), bio: bio.value };
    if (avatarBaru !== undefined) body.avatar = avatarBaru;
    if (bannerBaru !== undefined) body.banner = bannerBaru;
    if (temaBerubah) body.tema = tema.preset === "custom" ? { preset: "custom", aksen: tema.aksen, latar: tema.latar, sisi: tema.sisi, v: 2 } : { preset: tema.preset, v: 2 };
    btn.disabled = true; btn.textContent = "Menyimpan...";
    try {
      await api("/api/me", { method: "POST", body: JSON.stringify(body) });
      if (body.tema) Tema.simpan(body.tema);
      ok.style.display = "block";
      setTimeout(() => window.location.reload(), 600);
    } catch (e) {
      err.textContent = e.message;
      btn.disabled = false; btn.textContent = "Simpan";
    }
  });
}

async function requireAuth() {
  try {
    const data = await api("/api/me");
    if (Array.isArray(data.pangkatList)) PANGKAT_LIST = data.pangkatList;
    const u = data.user;
    if (u && u.tema && u.tema.v === 2 && u.tema.preset && JSON.stringify(u.tema) !== JSON.stringify(Tema.baca())) Tema.simpan(u.tema);
    return u;
  } catch (e) {
    window.location.href = "index.html";
    return null;
  }
}

(function () {
  if (!window.matchMedia || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const SEL = ".stat-card .value, .pill .num, .tile b";
  const RE = /^(\s*)(\d+(?:[.,]\d{1,2})?)([\s\S]*)$/;

  function run(el) {
    const txt = el.textContent;
    const st = el._cu || (el._cu = { final: null, running: false, raf: 0 });
    if (st.running || txt === st.final) return;
    const m = txt.match(RE);
    if (!m) { st.final = txt; return; }
    const raw = m[2], dec = (raw.split(/[.,]/)[1] || "").length, sep = raw.includes(",") ? "," : ".";
    const target = parseFloat(raw.replace(",", "."));
    if (!isFinite(target) || target === 0) { st.final = txt; return; }
    st.final = txt; st.running = true;
    const t0 = performance.now(), dur = 750;
    (function frame(now) {
      const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      const v = (target * e).toFixed(dec).replace(".", sep);
      el.textContent = p < 1 ? m[1] + v + m[3] : txt;
      if (p < 1) st.raf = requestAnimationFrame(frame);
      else st.running = false;
    })(t0);
  }

  function start() {
    new MutationObserver((list) => {
      const seen = new Set();
      list.forEach((mu) => {
        const n = mu.target.nodeType === 3 ? mu.target.parentElement : mu.target;
        if (!n || !n.closest) return;
        const el = n.closest(SEL);
        if (el) seen.add(el);
        else if (n.querySelectorAll && mu.addedNodes.length) n.querySelectorAll(SEL).forEach((x) => seen.add(x));
      });
      seen.forEach(run);
    }).observe(document.body, { childList: true, characterData: true, subtree: true });
  }
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
