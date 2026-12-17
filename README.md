<p align="center">
  <img src="docs/img/banner.png" alt="Wish You WASH Here" width="100%">
</p>

<p align="center">
  <a href="https://wish-you-wash-here-gold.vercel.app"><img src="https://img.shields.io/badge/Demo-Live-ef5a2f?style=for-the-badge&logo=vercel&logoColor=white" alt="Demo"></a>
  <a href="#video-demo"><img src="https://img.shields.io/badge/Video-Demo-5b2333?style=for-the-badge&logo=googledrive&logoColor=white" alt="Video"></a>
  <img src="https://img.shields.io/badge/HTML_CSS_JS-vanilla-ddeb3a?style=for-the-badge&logo=javascript&logoColor=5b2333" alt="HTML CSS JS">
  <img src="https://img.shields.io/badge/Supabase-PostgreSQL-3ecf8e?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase">
  <img src="https://img.shields.io/badge/SDG-8-a21942?style=for-the-badge" alt="SDG 8">
</p>

<p align="center">
  <b>Web app laundry untuk UMKM</b>: jumlah pakaian tercatat, nota dikirim ke WhatsApp,<br>
  pelanggan bisa pesan, lacak, dan bayar dari HP, pemilik punya dashboard rekap harian.
</p>

<p align="center">
  Karya Tim <b>Stop The Coding</b> untuk <b>Web Application Competition TECHCOMFEST 2027</b><br>
  Sub-Tema 2: <i>Economy &amp; Digital Empowerment (UMKM/Ekonomi Kreatif)</i> · SDG 8 Decent Work and Economic Growth
</p>

---

## Daftar Isi
- [Video Demo](#video-demo)
- [Latar Belakang](#latar-belakang)
- [Masalah dan Solusi](#masalah-dan-solusi)
- [Fitur](#fitur)
- [Tampilan](#tampilan)
- [Alur Pesanan](#alur-pesanan)
- [Coba Sendiri](#coba-sendiri)
- [Keamanan Data](#keamanan-data)
- [Teknologi](#teknologi)
- [Struktur Database](#struktur-database)
- [Struktur Folder](#struktur-folder)
- [Menjalankan di Komputer Sendiri](#menjalankan-di-komputer-sendiri)
- [Dampak untuk UMKM](#dampak-untuk-umkm)
- [Rencana Pengembangan](#rencana-pengembangan)
- [Tim](#tim)
- [Kredit Aset](#kredit-aset)

---

## Video Demo
🎬 **Tonton di sini:** (menyusul)

🔗 **Coba langsung:** https://wish-you-wash-here-gold.vercel.app

## Latar Belakang
Usaha laundry kiloan adalah salah satu UMKM yang paling banyak ditemui di sekitar kita. Sayangnya, sebagian besar masih dikelola manual: nota kertas, catatan di buku, dan konfirmasi lewat chat satu per satu. Akibatnya pakaian sering **tertukar atau hilang**, pelanggan **bolak-balik bertanya** soal status cucian, dan pemilik **sulit merekap pemasukan**.

**Wish You WASH Here** hadir sebagai web app sederhana yang bisa langsung dipakai laundry kecil tanpa aplikasi tambahan. Cukup buka dari browser di laptop atau HP.

## Masalah dan Solusi
| Masalah | Solusi di Wish You WASH Here |
|---|---|
| 👕 Pakaian **tertukar atau kurang** saat diambil | Jumlah **per jenis pakaian** dicatat di nota, lalu **dihitung ulang saat serah terima**. Kalau jumlahnya beda, sistem langsung memberi peringatan. |
| 🧾 **Nota kertas** mudah hilang atau luntur | **Nota digital** dikirim ke WhatsApp dan bisa dibuka kapan saja lewat link. |
| ❓ Pelanggan terus **bertanya status** cucian | Halaman **lacak pesanan** dengan timeline status, cukup kode nota + 4 digit akhir WhatsApp. |
| ⏰ Pelanggan **lupa mengambil** cucian | **Pengingat ambil** lewat WhatsApp sekali klik. |
| 🚶 Harus datang ke outlet untuk pesan dan bayar | **Pesan online tanpa akun** (dijemput atau antar sendiri) dan **bayar QRIS/transfer** dari HP. |
| 📒 Pemilik sulit **merekap pemasukan** | **Rekap harian** otomatis, terpisah QRIS, tunai, dan transfer. |
| 🔁 Sulit membuat pelanggan **kembali lagi** | **Stamp card**: 5x cuci = 1 voucher cuci kering gratis. |

## Fitur

### 🧺 Untuk Pelanggan
- **Kalkulator Hitung & Pesan**: perkiraan biaya, ongkir, dan waktu selesai sebelum memesan. Antar-jemput gratis mulai 5 kg.
- **Pesan online tanpa akun**: pilih dijemput atau antar sendiri, pilih layanan, catat jenis dan jumlah pakaian, pilih jadwal.
- **Lacak pesanan**: kode PSN/WYW + 4 digit akhir WhatsApp, lengkap dengan timeline status dan rincian pakaian.
- **Bayar dari rumah**: QRIS atau transfer, lalu lapor bayar ke kasir.
- **Stamp card**: stamp bertambah otomatis tiap cucian selesai, 5 stamp = 1 voucher cuci kering gratis (maks 8 kg).
- **Panduan label baju** dan FAQ di landing page.

### 🧑‍💼 Untuk Pemilik / Kasir (Dashboard)
- **Ringkasan hari ini**: pemasukan, order aktif, dan daftar yang perlu ditindak.
- **Pesanan masuk realtime**: badge pesanan baru, detail pakaian dari pelanggan, terima, jemput, atau tolak dengan alasan.
- **Order baru**: data dari pesanan online terisi otomatis, tinggal timbang. Total, ongkir, dan voucher dihitung otomatis.
- **Nota digital ke WhatsApp** beserta link lacak untuk pelanggan.
- **Status satu klik**: Diterima → Dicuci → Disetrika → Siap Diambil → Selesai.
- **Konfirmasi pembayaran**: badge "Cek bayar" saat pelanggan lapor sudah bayar.
- **Pengingat ambil** lewat WhatsApp.
- **Serah terima dengan cek jumlah** per jenis pakaian, wajib catatan kalau ada selisih.
- **Rekap harian** per metode bayar, siap dicetak.

### ✨ Pengalaman Pengguna
- Animasi **loading mesin cuci** saat pertama membuka web.
- Animasi muncul saat discroll dan menu HP dengan transisi.
- **Responsif** di laptop maupun HP, termasuk dashboard.

## Tampilan

### 💻 Laptop
| | |
|---|---|
| <img src="docs/img/landing.png" alt="Landing page"><br>**Landing page** | <img src="docs/img/hitung.png" alt="Hitung dan Pesan"><br>**Kalkulator Hitung &amp; Pesan** |
| <img src="docs/img/dashboard.png" alt="Dashboard"><br>**Ringkasan dashboard** | <img src="docs/img/pesanan-masuk.png" alt="Pesanan masuk"><br>**Detail pesanan masuk** |
| <img src="docs/img/nota.png" alt="Nota"><br>**Nota tersimpan, kirim ke WhatsApp** | <img src="docs/img/bayar-konfirmasi.png" alt="Konfirmasi bayar"><br>**Konfirmasi pembayaran** |
| <img src="docs/img/serah-terima.png" alt="Serah terima"><br>**Serah terima + cek jumlah** | <img src="docs/img/rekap.png" alt="Rekap harian"><br>**Rekap harian** |

### 📱 HP
| | | | |
|---|---|---|---|
| <img src="docs/img/hp-landing.png" alt="Landing HP"><br>**Landing** | <img src="docs/img/hp-menu.png" alt="Menu HP"><br>**Menu** | <img src="docs/img/hp-pesan.png" alt="Form pesan"><br>**Form pesan** | <img src="docs/img/hp-kode.png" alt="Kode pesanan"><br>**Kode pesanan** |
| <img src="docs/img/hp-lacak.png" alt="Lacak"><br>**Lacak status** | <img src="docs/img/hp-qris.png" alt="QRIS"><br>**Bayar QRIS** | <img src="docs/img/hp-stamp.png" alt="Stamp card"><br>**Stamp card** | <img src="docs/img/hp-dashboard.png" alt="Dashboard HP"><br>**Dashboard di HP** |

## Alur Pesanan
```mermaid
flowchart TD
    A["🧺 Pelanggan isi form pesan<br/>(tanpa akun)"] --> B["Kode PSN-xxx terbit"]
    B --> C{"Kasir cek<br/>Pesanan Masuk"}
    C -- "Tolak + alasan" --> X["Pelanggan dikabari lewat WhatsApp"]
    C -- "Terima" --> D["Dijemput kurir<br/>atau diantar pelanggan"]
    D --> E["Ditimbang dan dihitung per item<br/>Nota WYW-xxx terbit"]
    E --> F["Nota digital dikirim ke WhatsApp"]
    F --> G["Pelanggan lacak dan bayar<br/>QRIS / transfer dari HP"]
    G --> H["Kasir konfirmasi lunas"]
    H --> I["Dicuci, disetrika, siap diambil<br/>+ pengingat WhatsApp"]
    I --> J["Serah terima:<br/>cek jumlah per jenis pakaian"]
    J --> K["✅ Selesai: +1 stamp,<br/>masuk rekap harian"]
```

## Coba Sendiri
| Peran | Cara mencoba |
|---|---|
| Pelanggan | Buka [halaman pesan](https://wish-you-wash-here-gold.vercel.app/pesan.html), isi form, lalu lacak dengan kode yang muncul |
| Lacak contoh | `WYW-002` + `0002`, atau `PSN-001` + `0011` |
| Pemilik / kasir | [Login](https://wish-you-wash-here-gold.vercel.app/login.html) dengan `kasir@wywh.id` / `laundry123` |

> Data tersimpan di Supabase. Tombol **Reset Data Demo** di dashboard mengembalikan data contoh.

## Keamanan Data
- Pelanggan **tidak bisa membaca tabel** secara langsung (Row Level Security aktif).
- Pelanggan hanya bisa memanggil 3 fungsi database: kirim pesanan, lacak, dan lapor bayar. Lacak dan lapor bayar wajib **kode + 4 digit akhir WhatsApp**, jadi orang lain tidak bisa mengintip pesanan.
- Semua data pesanan dicek ulang di database (layanan, jumlah pakaian, tanggal), bukan hanya di browser.
- Dashboard hanya bisa dibuka pemilik yang login lewat Supabase Auth. Pendaftaran akun baru dimatikan.
- Kunci di `public/js/database.js` adalah *anon/publishable key* yang memang dibuat untuk publik. *Service role key* tidak pernah dipakai di frontend maupun di repo.

## Teknologi
| Bagian | Teknologi |
|---|---|
| Frontend | HTML5, CSS3, JavaScript (vanilla, tanpa framework) |
| Backend dan Database | Supabase: PostgreSQL, Row Level Security, fungsi SQL, Realtime |
| Login pemilik | Supabase Auth |
| Hosting | Vercel |
| Font | Google Fonts: Bagel Fat One, Anton, DM Sans |
| Ikon | Font Awesome 6 |

## Struktur Database
```mermaid
erDiagram
    PESANAN |o--o| ORDERS : "diproses menjadi nota"
    PESANAN {
        text kode PK "PSN-xxx"
        text nama
        text wa
        text layanan
        numeric perkiraan_berat
        text cara "jemput / antar"
        text alamat
        date tanggal
        text jam
        jsonb items "jenis dan jumlah pakaian"
        boolean minta_voucher
        text status
        jsonb riwayat
        text nota_kode FK
    }
    ORDERS {
        text kode PK "WYW-xxx"
        text nama
        text wa
        text layanan
        numeric berat
        boolean parfum
        boolean antar
        boolean pakai_voucher
        jsonb items
        integer total
        text status
        jsonb riwayat
        jsonb bayar "lunas, metode, laporan bayar"
        jsonb pengingat
        jsonb diambil "hasil cek jumlah"
    }
```
Fungsi database untuk pelanggan: `buat_pesanan`, `lacak`, `lapor_bayar`. Untuk pemilik: `stamp_pelanggan`, `reset_demo`. Lihat `supabase/schema.sql`.

## Struktur Folder
```
wish-you-wash-here/         (monorepo)
├── public/                 ← FRONTEND
│   ├── index.html          landing page
│   ├── pesan.html          form pesan pelanggan
│   ├── nota.html           lacak dan bayar
│   ├── login.html          login pemilik
│   ├── dashboard.html      dashboard kasir
│   ├── css/                style.css (landing), app.css (halaman lain)
│   ├── js/                 database.js, main.js, pesan.js, nota.js, dashboard.js
│   └── assets/img/         gambar, logo, ikon
├── supabase/               ← BACKEND
│   ├── schema.sql          tabel, keamanan (RLS), fungsi
│   └── seed.sql            data contoh + reset_demo()
├── docs/                   ← dokumen perencanaan, desain, gambar README
├── vercel.json
└── README.md
```

## Menjalankan di Komputer Sendiri
**1. Siapkan database**
1. Buat project di [supabase.com](https://supabase.com).
2. SQL Editor → jalankan `supabase/schema.sql`, lalu `supabase/seed.sql`.
3. Authentication → Users → buat akun pemilik. Matikan *Allow new users to sign up*.
4. Isi `SUPABASE_URL` dan `SUPABASE_KEY` (anon/publishable) di `public/js/database.js`.

**2. Jalankan web**
1. Clone repo: `git clone https://github.com/nadsrayy/wish-you-WASH-here.git`
2. Buka folder di VS Code dan pasang ekstensi **Live Server**.
3. Klik kanan `public/index.html` → **Open with Live Server**.

## Dampak untuk UMKM
- **Lebih dipercaya pelanggan**: jumlah pakaian tercatat dan dicek bersama, nota tidak bisa hilang.
- **Hemat waktu**: pesan WhatsApp untuk nota, konfirmasi, dan pengingat dibuat otomatis.
- **Jangkauan lebih luas**: pelanggan bisa pesan dan bayar dari rumah.
- **Pelanggan kembali lagi** lewat stamp card.
- **Keuangan lebih rapi**: pemasukan harian langsung terekap per metode bayar.
- **Tanpa biaya mahal**: cukup browser, tanpa install aplikasi, dan bisa di-hosting gratis.

Hal-hal di atas mendukung **SDG 8**, yaitu pertumbuhan ekonomi dan pekerjaan yang layak, lewat digitalisasi usaha kecil di sekitar kita.

## Rencana Pengembangan
- Pembayaran QRIS otomatis lewat payment gateway, tanpa konfirmasi manual.
- Notifikasi WhatsApp otomatis lewat WhatsApp Business API.
- Dukungan beberapa outlet dan beberapa akun kasir.
- Laporan bulanan dan grafik pemasukan.
- Pelacakan kurir antar-jemput.

## Tim
**Stop The Coding** · SMA (SLUA) Saraswati 1 Denpasar

| Nama |
|---|
| Ni Kadek Nadila Rayanti Putri |
| Geronimo Dimas Satryo |

## Kredit Aset
- Font: Google Fonts (SIL Open Font License)
- Ikon: Font Awesome Free (CC BY 4.0 / SIL OFL / MIT)
- Ilustrasi laundry dan logo mesin cuci: Canva Elements
- Nota, animasi loading, dan banner README dibuat sendiri dengan CSS

## Penggunaan AI
AI digunakan sebagai asisten pemrograman. Seluruh kode telah dipahami, diuji, dan dapat dipertanggungjawabkan oleh tim.
