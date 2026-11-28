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

## 3. Rank di `lib/pangkat.js`
Sudah terisi 24 rank + `DEFAULT_ROLE_ID` (role dasar kepolisian). Cek nama pangkat & flag `hc`. Isi/ubah `roleId` tiap pangkat (urutan atas = pangkat tertinggi). Tambah/hapus baris bebas.
`hc: true` = otomatis jadi High Command. Gaji per pangkat juga diatur di file ini.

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

Sudah TIDAK dipakai lagi (hapus dari Vercel): `SETUP_SECRET`, `DISCORD_ROLE_HC`,
`DISCORD_ROLE_ANGGOTA`, `DISCORD_ROLE_LAIN`.

Setelah menambah/mengubah env → **Redeploy** (env baru hanya terbaca deployment baru).

## 5. Alur
Login Discord → cek sudah join server → cek punya role di `lib/pangkat.js` →
akun dibuat otomatis (login pertama) → pangkat & High Command ikut role tertinggi.
Pangkat disinkronkan ulang tiap login (sesi 12 jam).

## Catatan keamanan
- Jangan commit file `.env` (sudah ada di `.gitignore`). Pakai `.env.example` sebagai contoh.
- Kalau `.env` lama pernah ter-upload ke GitHub/tempat lain, ganti (rotate) semua secret-nya.
