# Perubahan keamanan

| # | Perbaikan | File |
|---|-----------|------|
| 1 | Command global (`shutdown`, `setgemini`, `setremovebg`, `setsavenow`, `setytcookies`, `updateytdlp`, `anticall`) hanya untuk owner asli, bukan pemilik jadibot | Hc.js |
| 2 | `.jadibot`: batas slot (`maxJadibot`, default 5) dan opsi `jadibotOwnerOnly`. Limit/money tak terbatas untuk pemilik jadibot TETAP ada (fitur disengaja) | Hc.js, settings.js |
| 3 | `vm.runInContext` diganti decoder murni (tanpa eksekusi kode) | lib/snapdecode.js, lib/igdl.js |
| 4 | Validasi URL berbasis hostname (anti-SSRF) untuk YouTube/TikTok/Instagram | lib/security.js, Hc.js, lib/igdl.js |
| 5 | TLS verify aktif default; remote components & auto-update yt-dlp jadi opt-in | lib/function.js, lib/ytdlp-opts.js |
| 6 | Cek owner pakai kecocokan persis + dukungan LID (`participantAlt`, `settings.ownerLid`) | lib/security.js, Hc.js, src/message.js |
| 7 | Hanya proses `messages.upsert` bertipe `notify`, semua pesan dalam batch, abaikan >60 detik & status@broadcast | index.js |

## Variabel lingkungan baru
- `ALLOW_INSECURE_TLS=1` : matikan verifikasi TLS (hanya jika terpaksa)
- `YT_REMOTE_COMPONENTS=ejs:github` : aktifkan lagi unduhan komponen yt-dlp dari GitHub
- `YT_AUTO_UPDATE=1` : aktifkan lagi auto-update yt-dlp nightly saat start

## Tes
`node tests/security.test.mjs`

## Putaran 2 (hasil tes Termux)
| Perbaikan | File |
|-----------|------|
| `ytmp3`/`ytmp4` error `spawn ... yt-dlp ENOENT`: binary yt-dlp sekarang dicari & DICOBA dijalankan (env `YTDLP_PATH` -> Termux: yt-dlp di PATH -> node_modules). Pesan error ke user ramah, petunjuk lengkap di console owner | lib/ytdlp-opts.js, lib/ytmp4.js, Hc.js |
| Tulis database dibatasi maks 1x / 2 detik (sebelumnya tiap pesan), di-flush saat proses berhenti | index.js |

### Termux
```
pkg install yt-dlp ffmpeg python
```
Lalu jalankan bot lagi (atau langsung coba command, resolver akan mencoba ulang). Sebaiknya proyek ditaruh di `~/` (home Termux), bukan `/storage/emulated/0`, karena penyimpanan bersama bersifat noexec dan tidak mendukung symlink.

## Putaran 3 (deploy Railway / Docker tanpa terminal)
| Perbaikan | File |
|-----------|------|
| yt-dlp dipasang saat build via pip (`yt-dlp[default]`), `YTDLP_PATH` + `YOUTUBE_DL_SKIP_DOWNLOAD` diatur; `SESSION_DIR=database/sessions` agar satu volume cukup | Dockerfile |
| `.dockerignore` agar `sessions/`, `database/`, `.env`, `node_modules` tidak ikut masuk image | .dockerignore |
| Tanpa terminal & tanpa `PHONE_NUMBER`: tampilkan pesan jelas dan menunggu, bukan crash-loop minta kode pairing | index.js |
| Folder `database/temp` dibuat saat start (volume baru kosong) | index.js |
| Variabel `OWNER_NUMBER`, `OWNER_LID`, `GEMINI_API_KEY` menimpa settings | settings.js |
| Panduan deploy Railway/Docker | README.md |
