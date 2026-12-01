# Setup Login Discord — Kepolisian Nexotis

## 1. Discord Developer Portal
1. https://discord.com/developers/applications → pilih aplikasi kamu (atau New Application).
2. **OAuth2** → salin **Client ID** dan **Client Secret**.
3. **OAuth2 → Redirects** → Add Redirect, isi PERSIS:
   `https://DOMAIN-KAMU.vercel.app/auth/discord/callback`
   (pakai domain production yang tetap, bukan URL preview yang berubah tiap deploy)
4. Tidak perlu bot dan tidak perlu Privileged Intents.

## 2. Ambil ID
Discord → User Settings → Advanced → aktifkan **Developer Mode**.
- **Guild ID**: klik kanan ikon server → Copy Server ID.
- **Role ID**: Server Settings → Roles → klik kanan role → Copy Role ID.

## 3. Rank dan High Command di `lib/pangkat.js`
Daftar `RANKS` diurutkan dari pangkat tertinggi (atas) ke terendah (bawah). Kalau seseorang punya lebih dari satu role rank, yang dipakai yang paling atas.

| Field | Isi |
|---|---|
| `nama` | nama pangkat yang tampil di website, juga nama role |
| `roleId` | ID role Discord pangkat itu (string 17-20 digit). Kosong = dilewati |
| `gaji` | gaji mingguan flat |
| `gol` | golongan untuk badge: `pati`, `pamen`, `pama`, `detektif`, `bintara`, `tamtama` |
| `hc` | `true` = otomatis High Command |

- `DEFAULT_ROLE_ID`: role dasar yang wajib dimiliki semua anggota. Tanpa role ini login ditolak.
- `HC_ROLE_ID_BAWAAN`: ID role High Command khusus. Siapa pun yang punya role ini jadi High Command, apa pun pangkatnya. Boleh juga diisi lewat env `DISCORD_ROLE_HC`. Dia tetap harus punya role pangkat untuk bisa login.
- `GOLONGAN`: nama dan keterangan tiap golongan yang tampil di badge.

Tambah atau hapus pangkat cukup dengan menambah atau menghapus satu baris.

## 4. Environment Variables di Vercel
Project → Settings → Environment Variables:

| Nama | Wajib | Isi |
|---|---|---|
| `DISCORD_CLIENT_ID` | ya | Client ID aplikasi Discord |
| `DISCORD_CLIENT_SECRET` | ya | Client Secret aplikasi Discord |
| `DISCORD_REDIRECT_URI` | ya | `https://DOMAIN-KAMU.vercel.app/auth/discord/callback` |
| `DISCORD_GUILD_ID` | ya | ID server Discord |
| `SESSION_SECRET` | ya | string acak panjang (min 32 karakter) |
| `UPSTASH_REDIS_REST_URL` | ya | dari Upstash |
| `UPSTASH_REDIS_REST_TOKEN` | ya | dari Upstash |
| `CLOUDINARY_CLOUD_NAME` | ya | seperti sebelumnya |
| `CLOUDINARY_UPLOAD_PRESET` | ya | seperti sebelumnya |
| `DISCORD_WEBHOOK_URL` | opsional | log absensi / anggota baru |
| `DISCORD_WEBHOOK_GAJI_URL` | opsional | log gaji |
| `SITE_URL` | opsional | `https://DOMAIN-KAMU.vercel.app` (link di notifikasi) |
| `DISCORD_ROLE_HC` | opsional | ID role High Command (alternatif dari `HC_ROLE_ID_BAWAAN`) |

Sudah TIDAK dipakai lagi (hapus dari Vercel): `SETUP_SECRET`, `DISCORD_ROLE_ANGGOTA`, `DISCORD_ROLE_LAIN`.

Setelah menambah/mengubah env → **Redeploy** (env baru hanya terbaca deployment baru).

## 5. Alur
Login Discord → cek sudah join server → cek punya role di `lib/pangkat.js` →
akun dibuat otomatis (login pertama) → pangkat, badge, dan High Command ikut role.
High Command didapat dari flag `hc` pangkat atau dari `HC_ROLE_ID`.
Semuanya disinkronkan ulang tiap login (sesi 12 jam).

## 6. Pengaturan anggota
Menu **Pengaturan Profil** di sidebar punya empat tab:
- **Profil**: nama karakter, foto, banner, bio. Bio dan foto akun Discord tidak bisa diubah dari website, itu lewat aplikasi Discord.
- **Tampilan**: tema Dinas, Nexotis, Natal, Malam, Biru Dinas, Hijau Lapangan, atau warna sendiri (aksen, latar, sidebar). Tersimpan di akun.
- **Role & Badge**: nama role, golongan, status High Command, dan arti tiap badge.
- **Perangkat**: musik, hitung mundur Tahun Baru, tampilkan detik, lampu dan salju. Tersimpan di perangkat itu saja.

## 7. File yang biasa diedit
- `app.js`: `LOGO_URL` (link langsung gambar Imgur, kosong = lencana bawaan), `MARQUEE_TEXT` (teks berjalan).
- `natal.js`: `CONFIG.target`, `tahun`, `musikUrl` (link YouTube atau mp3), `musikVolume`.
- `tema.js`: `BAWAAN` adalah tema untuk anggota yang belum memilih (sekarang `dinas`). Tema Natal, Nexotis (pink), Malam, Biru Dinas, dan Hijau Lapangan tetap bisa dipilih di Pengaturan.

## Catatan keamanan
- Jangan commit file `.env` (sudah ada di `.gitignore`). Pakai `.env.example` sebagai contoh.
- Kalau `.env` lama pernah ter-upload ke GitHub/tempat lain, ganti (rotate) semua secret-nya.
