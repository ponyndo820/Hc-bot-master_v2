run project
    yarn install
    yarn start 
    
    
Baca dulu structure project terlebih dahulu sebelum memulai menulis code. jangan mehapus atau merubah code yang sudah jalan.
jangan lupa untuk memberi tanda komentar /**/ atau //, di setiap perubahan.
kirim kan code langsung dan jangan mengirim file code,
tanya dulu sebelum melakukan perubahan,
kirm kan foto hasil tes,
Sebutkan apa yang di ubah atau yang di tampilkan,
tulis code sesuai dengan kemauan pemilik code,
saran kan code yang harus di ubah atau mehapus code jangan bertindak tanpa perintah.
Semua fitur baru harus di data dulu di ./database/A dan ./database/A.txt
fitur baru akan di taruh di menu setelah ujicoba selama 3 hari berhasil tanpa error.

## 🗂 Structure Project 
```
├── database             Database bot
│   ├── A                Catatan update dan fitur bot 
│   ├── A.txt            ^
│   └── mhcf108k.gpg     Tidak ada fungsi nya ☕🗿
├── game                 Modul game bot
│   ├── fisht.js
│   ├── tictactoe-bot.js
│   └── tictactoe.js
├── lib                  Modul pendukung bot
│   ├── ☕🗿             Experiental 
│   │  └── hhhh.js
│   ├── antibot.js       Peringatan ada bot lain di grup
│   ├── anticall.js      Menolak panggilan secara otomatis
│   ├── antilink.js      Mehapus link yang di kirim ke grup 
│   ├── banchat.js       Ban chat/grup supaya tidak bisa mengunakan bot
│   ├── converter.js     Konversi ffmpeg (.toaudio, .togif, dll)
│   ├── function.js      Fungsi pembantu bot
│   ├── gemini.js        Model ai
│   ├── igdl.js          unduh video/foto dari Instagram
│   ├── jadibot.js       sesi jadibot + pemulihan otomatis + stopJadibot
│   ├── maintenance.js   backup dan pembersihan sampah
│   ├── premium.js       Akses premium 
│   ├── randompony.rb    Mengambil gambar random pony
│   ├── removebg.js      Penghapus background (API remove.bg)
│   ├── saudio.js        Stiker audio
│   ├── savenow.js       Jalur cadangan unduhan lewat API SaveNow
│   ├── scurity.js       Keamanan bot
│   ├── snapdecode.js
│   ├── spotify.js       Unduh lagu dari spotify
│   ├── ssweb.rb         screenshot web
│   ├── toqr.js          Pembuat qr code 
│   ├── uploader.js      Uguu.se dan konversi webp ke mp4 (Ezgif)
│   ├── welcome.js       Ucapan selamat datang
│   ├── ytdlp-opts.js    Opsi yt-dlp, cookies dan pembaruan yt-dlp
│   └── ytmp4.js         unduh video YouTube
├── Panduan penggunaan
│   ├── Claude.md
│   └── Panduanrun.md
├── scrape
│   ├── doaharian.json
│   ├── quotes.json
│   ├── quotesislami.json
│   ├── tahlil.json
│   └── thumbnail.js
├── src                  Media bot 
│   ├── media
│   │   ├── fake.pdf
│   │   └── menu.mp4
│   ├── antispam.js
│   ├── database.js
│   ├── message.js
│   └── server.js
├── .gitignore
├── app.json
├── Dockerfile           Untuk deploy server vps
├── gitignore.txt
├── Hc.js                Semua command bot 
├── index.js             Koneksi WhatsApp, event, interval otomatis
├── LICENSE              Lisensi script 
├── main.js              Pembungkus: me-restart bot otomatis bila crash
├── package.json
├── Procfile
├── README.md
├── settings.js          Pengaturan bot
└── speed.py             Tes kecepatan koneksi internet bot
```