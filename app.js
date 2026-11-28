// ====== LOGO ======
// Tempel link langsung gambar dari Imgur di sini, contoh:
//   const LOGO_URL = "https://i.imgur.com/abcd123.png";
// (harus link "i.imgur.com/....png/jpg", bukan link halaman imgur.com/a/...)
// Kosong / gagal dimuat = otomatis pakai lencana SVG bawaan.
const LOGO_URL = "https://i.imgur.com/LqH5Ain.png";

const LOGO_FALLBACK_SVG = '<svg class="logo-svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6z"/><path d="M12 8.2l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3-2.4 1.3.5-2.6-1.9-1.8 2.6-.4z" fill="currentColor" stroke="none"/></svg>';
const LOGO_SVG = LOGO_URL
  ? `<img class="logo-img" src="${LOGO_URL}" alt="Logo Kepolisian Nexotis" referrerpolicy="no-referrer" onerror="this.outerHTML=LOGO_FALLBACK_SVG">`
  : LOGO_FALLBACK_SVG;
// Isi semua tempat logo statis (halaman login) + favicon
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
  try { data = await res.json(); } catch (e) { /* no body */ }
  if (!res.ok) throw new Error((data && data.error) || `Terjadi kesalahan (${res.status})`);
  return data;
}

// Daftar pangkat resmi (tertinggi -> terendah). Sumbernya lib/pangkat.js di
// server; diisi otomatis oleh requireAuth() dari respons /api/me.
let PANGKAT_LIST = [];
const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function formatTanggal(iso) {
  return new Date(iso + "T00:00:00").toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
}
// PENTING: pakai getter LOKAL (getFullYear/getMonth/getDate), BUKAN
// toISOString() — soalnya toISOString() selalu convert ke UTC, dan device
// anggota (WIB, UTC+7) bisa kegeser mundur 1 hari kalau lagi jam 00:00–06:59
// WIB (masih "kemarin" di UTC). Semua Date di sini dibuat/dimanipulasi pakai
// getter/setter lokal juga (getDay, setDate, dst), jadi ini konsisten.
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

// Hitung statistik akumulasi (jam kerja/hadir/izin/cuti/alpa) dari daftar
// record absensi, terhitung sejak `mulaiIso` (bukan Senin-Minggu kalender
// yang berjalan otomatis) sampai hari ini. Angkanya numpuk terus dan CUMA
// balik ke 0 kalau High Command klik "Reset Semua Duty" di Panel Rekap —
// itu yang menggeser `mulaiIso` (periodeMulai) ke tanggal reset.
// mulaiIso wajib diisi caller (ambil dari periodeMulai API, di-max-kan sama
// tanggal bergabung anggota kalau dia baru gabung setelah periode dimulai).
function calcStatsFromRecords(records, mulaiIso) {
  const todayStr = toISO(new Date());
  const mulai = mulaiIso || todayStr;
  const rangeDates = eachDateInRange(mulai, todayStr);
  const rangeSet = new Set(rangeDates);
  const hadirDays = new Set(), izinDays = new Set(), cutiDays = new Set();
  let totalMinutes = 0;

  records.forEach((a) => {
    if (a.status !== "diterima") return; // pending & ditolak nggak ikut dihitung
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

// Tanggal efektif mulai hitung buat 1 anggota: yang lebih baru antara mulainya
// periode global (periodeMulai) sama tanggal dia gabung — biar anggota yang
// baru gabung di tengah periode nggak keitung "alpa" buat hari sebelum dia ada.
function effectiveMulai(periodeMulai, bergabung) {
  if (bergabung && bergabung > periodeMulai) return bergabung;
  return periodeMulai;
}

// Teks berjalan di bawah navbar — gaya kayak website instansi resmi (mis.
// polri.go.id). Edit teksnya di sini kalau mau ganti pengumuman.
const MARQUEE_TEXT = "Selamat datang di Website Kepolisian Nexotis roleplaying, Tolong ketika ingin laporan arrest record atau duty, dll.. isi yang benar ya temen-temen..";

/* ====== Sidebar kiri ====== */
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
        <div class="sb-brand-text"><b>Kepolisian</b><small>Nexotis Roleplay</small></div>
      </div>

      <div class="sb-user">
        <div class="avatar" id="sb-avatar">${user.avatar ? "" : esc(initials)}</div>
        <div class="sb-user-info">
          <div class="name" title="${esc(nama)}">${esc(nama)}</div>
          <div class="rank">${esc(user.pangkat || "-")}</div>
          ${user.isHighCommand ? '<span class="sb-badge">High Command</span>' : ""}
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
      <div class="topbar-brand"><span class="flag">${LOGO_SVG}</span><b>Kepolisian Nexotis</b></div>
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
    try { await api("/api/logout", { method: "POST" }); } catch (e) { /* tetap lanjut ke login */ }
    window.location.href = "index.html";
  });
  document.getElementById("menu-pengaturan-profil").addEventListener("click", () => {
    closeSb();
    openProfileSettingsModal(user);
  });
}

// Kompres foto profil di browser sebelum dikirim (sama alasannya kayak foto
// bukti absensi di dashboard.html) — tapi avatar dibuat persegi & lebih kecil
// karena cuma ditampilin sebagai lingkaran mungil di navbar & struktur.
function compressAvatarFile(file, maxDim = 480, quality = 0.75) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      // Crop ke tengah jadi bujur sangkar dulu, biar avatar nggak gepeng.
      const side = Math.min(img.width, img.height);
      const sx = (img.width - side) / 2;
      const sy = (img.height - side) / 2;
      const dim = Math.min(side, maxDim);
      const canvas = document.createElement("canvas");
      canvas.width = dim;
      canvas.height = dim;
      canvas.getContext("2d").drawImage(img, sx, sy, side, side, 0, 0, dim, dim);
      URL.revokeObjectURL(objectUrl);
      let q = quality;
      let dataUrl = canvas.toDataURL("image/jpeg", q);
      while (dataUrl.length * 0.75 > 400 * 1024 && q > 0.35) {
        q -= 0.12;
        dataUrl = canvas.toDataURL("image/jpeg", q);
      }
      resolve(dataUrl);
    };
    img.onerror = () => { URL.revokeObjectURL(objectUrl); reject(new Error("Gagal memuat foto.")); };
    img.src = objectUrl;
  });
}

// Modal Pengaturan Profil — di-inject sekali ke <body>, dipakai di semua
// halaman yang manggil renderNavbar. Bisa ubah nama karakter & foto profil.
function openProfileSettingsModal(user) {
  let modal = document.getElementById("profile-settings-modal");
  let pendingAvatar; // undefined = nggak diubah, null = dihapus, string = foto baru
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "profile-settings-modal";
    modal.className = "modal-overlay";
    modal.innerHTML = `
      <div class="modal-box" style="text-align:left;max-width:360px">
        <h2 style="margin-bottom:14px;text-align:center">Pengaturan Profil</h2>
        <div class="avatar-upload-wrap">
          <div class="avatar-upload-circle" id="ps-avatar-circle">Pilih Foto</div>
          <input type="file" id="ps-avatar-input" accept="image/*" style="display:none">
          <button type="button" class="btn-link" id="ps-avatar-remove" style="display:none">Hapus Foto</button>
        </div>
        <div class="form-group"><label for="ps-nama">Nama Karakter</label><input type="text" id="ps-nama" placeholder="nama character kamu" maxlength="100"></div>
        <div class="form-group"><label for="ps-bio">Bio <span style="font-weight:400;color:var(--faint)">(tampil di profil)</span></label><textarea id="ps-bio" maxlength="300" placeholder="cerita singkat tentang karakter kamu..." style="min-height:74px"></textarea></div>
        <div class="error-msg" id="ps-error"></div>
        <div class="sub" id="ps-success" style="color:#22c55e;display:none;margin-bottom:8px">Profil berhasil diperbarui.</div>
        <div style="display:flex;gap:8px;justify-content:center">
          <button class="btn btn-secondary" id="ps-cancel">Tutup</button>
          <button class="btn btn-primary" id="ps-save">Simpan</button>
        </div>
      </div>`;
    document.body.appendChild(modal);

    document.getElementById("ps-cancel").addEventListener("click", () => modal.classList.remove("open"));

    const circle = document.getElementById("ps-avatar-circle");
    const input = document.getElementById("ps-avatar-input");
    circle.addEventListener("click", () => input.click());
    input.addEventListener("change", async (e) => {
      const file = e.target.files[0];
      input.value = "";
      if (!file) return;
      const errorEl = document.getElementById("ps-error");
      errorEl.textContent = "";
      try {
        const dataUrl = await compressAvatarFile(file);
        modal.dataset.pendingAvatar = dataUrl;
        circle.style.backgroundImage = `url('${dataUrl}')`;
        circle.style.backgroundSize = "cover";
        circle.textContent = "";
        document.getElementById("ps-avatar-remove").style.display = "inline-block";
      } catch (err) {
        errorEl.textContent = err.message;
      }
    });
    document.getElementById("ps-avatar-remove").addEventListener("click", () => {
      modal.dataset.pendingAvatar = "__remove__";
      circle.style.backgroundImage = "";
      circle.textContent = "Pilih Foto";
      document.getElementById("ps-avatar-remove").style.display = "none";
    });

    document.getElementById("ps-save").addEventListener("click", async () => {
      const errorEl = document.getElementById("ps-error");
      const successEl = document.getElementById("ps-success");
      errorEl.textContent = "";
      successEl.style.display = "none";
      const namaKarakter = document.getElementById("ps-nama").value.trim();

      const body = { updateProfile: true, namaKarakter, bio: document.getElementById("ps-bio").value };
      const pending = modal.dataset.pendingAvatar;
      if (pending === "__remove__") body.avatar = null;
      else if (pending) body.avatar = pending;

      const btn = document.getElementById("ps-save");
      btn.disabled = true; btn.textContent = "Menyimpan...";
      try {
        await api("/api/me", { method: "POST", body: JSON.stringify(body) });
        successEl.style.display = "block";
        delete modal.dataset.pendingAvatar;
        setTimeout(() => window.location.reload(), 700);
      } catch (err) {
        errorEl.textContent = err.message;
      } finally {
        btn.disabled = false; btn.textContent = "Simpan";
      }
    });
  }

  document.getElementById("ps-error").textContent = "";
  document.getElementById("ps-success").style.display = "none";
  document.getElementById("ps-nama").value = user.namaKarakter || "";
  document.getElementById("ps-bio").value = user.bio || "";
  document.getElementById("ps-avatar-remove").style.display = user.avatar ? "inline-block" : "none";
  delete modal.dataset.pendingAvatar;
  const circle = document.getElementById("ps-avatar-circle");
  if (user.avatar) {
    circle.style.backgroundImage = `url('${user.avatar}')`;
    circle.style.backgroundSize = "cover";
    circle.textContent = "";
  } else {
    circle.style.backgroundImage = "";
    circle.textContent = "Pilih Foto";
  }
  modal.classList.add("open");
}

// Dipanggil di awal tiap halaman terproteksi (dashboard/rekap).
// Kalau belum login, lempar ke index.html. Return user atau null.
async function requireAuth() {
  try {
    const data = await api("/api/me");
    if (Array.isArray(data.pangkatList)) PANGKAT_LIST = data.pangkatList;
    return data.user;
  } catch (e) {
    window.location.href = "index.html";
    return null;
  }
}


/* ====== Efek halus: angka statistik naik pelan-pelan (count-up) ======
   Cuma jalan di angka yang berubah dari nilai sebelumnya (mis. data baru
   selesai dimuat). Mati otomatis kalau perangkat set "kurangi gerakan". */
(function () {
  if (!window.matchMedia || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const SEL = ".stat-card .value, .pill .num, .tile b";
  const RE = /^(\s*)(\d+(?:[.,]\d{1,2})?)([\s\S]*)$/;

  function run(el) {
    const txt = el.textContent;
    const st = el._cu || (el._cu = { final: null, running: false, raf: 0 });
    if (st.running || txt === st.final) return;        // tulisan kita sendiri / nilai sama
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
