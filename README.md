# Wish You WASH Here 🫧

> Web aplikasi laundry modern untuk UMKM: jumlah pakaian tercatat, nota dikirim ke WhatsApp, status cucian bisa dicek kapan saja, dan pemilik punya dashboard rekap pembayaran harian.

**Karya untuk Web Application Competition TECHCOMFEST 2027**
Sub-Tema 2: *Economy & Digital Empowerment (UMKM/Ekonomi Kreatif)* · SDG 8 (Decent Work and Economic Growth)

🔗 **Demo:** _(isi link Vercel)_ · 🎬 **Video:** _(isi link Google Drive)_

---

## Masalah
1. Pakaian pelanggan **tertukar atau kurang** saat diambil karena jumlah tidak tercatat.
2. **Nota kertas** mudah hilang atau rusak.
3. Pelanggan harus bertanya manual soal **status cucian**, dan sering **lupa mengambil** cucian yang sudah selesai.
4. Pemilik sulit **merekap pemasukan harian** dari QRIS, tunai, dan transfer.

## Fitur
**Pelanggan**
- Cek status cucian dengan nomor nota
- Menerima nota digital & pengingat ambil lewat WhatsApp

**Pemilik / Kasir (Dashboard)**
- Input order: layanan, berat, **rincian jumlah per jenis pakaian**
- **Verifikasi jumlah saat pengambilan** (dicocokkan dengan nota)
- Kirim nota ke WhatsApp pelanggan
- Update status: Diterima → Dicuci → Disetrika → Siap Diambil → Selesai
- Pengingat ambil cucian
- **Rekap harian** per metode pembayaran: QRIS, Tunai, Transfer

## Halaman
| Halaman | Untuk | Isi |
|---|---|---|
| `index.html` | Semua | Landing page, kalkulator biaya, cek status, panduan label baju |
| `nota.html?kode=WYW-001` | Pelanggan | Nota digital, status cucian, rincian pakaian, pembayaran |
| `login.html` | Pemilik / kasir | Masuk ke dashboard |
| `dashboard.html` | Pemilik / kasir | Ringkasan, order baru, daftar order, serah terima + cek jumlah, rekap harian |

## Akun Demo
- Email: `kasir@wywh.id`
- Password: `laundry123`

> Saat ini data masih disimpan di browser (localStorage) sebagai mode demo. Tombol **Reset Data Demo** di dashboard mengembalikan data contoh.

## Teknologi
| Bagian | Teknologi |
|---|---|
| Frontend | HTML5, CSS3, JavaScript (vanilla) |
| Backend | Vercel Serverless Functions (JavaScript, folder `api/`) |
| Database & Auth | Supabase (PostgreSQL + Auth) |
| Hosting | Vercel |
| Font | Google Fonts: Bagel Fat One, Anton, DM Sans |
| Ikon | Font Awesome 6 |

## Struktur Folder (monorepo)
```
wish-you-wash-here/
├── public/          ← FRONTEND (HTML, CSS, JS, gambar)
│   ├── index.html
│   ├── css/
│   ├── js/
│   └── assets/img/
├── api/             ← BACKEND (serverless function JavaScript)
├── supabase/        ← skema database (SQL)
├── docs/            ← dokumen perencanaan & desain
├── .env.example     ← daftar variabel rahasia (tanpa nilai)
├── vercel.json
└── README.md
```

## Menjalankan di Komputer Sendiri
1. Clone repo: `git clone https://github.com/USERNAME/wish-you-wash-here.git`
2. Buka folder di VS Code.
3. Install ekstensi **Live Server**.
4. Klik kanan `public/index.html` → **Open with Live Server**.

## Kredit Aset
- Font: Google Fonts (SIL Open Font License)
- Ikon: Font Awesome Free (CC BY 4.0 / SIL OFL / MIT)
- Ilustrasi laundry: _(isi sumber ilustrasi, misalnya Canva / Freepik / buatan sendiri)_
- Nota dan favicon dibuat sendiri dengan CSS/SVG

## Penggunaan AI
AI digunakan sebagai asisten pemrograman. Seluruh kode telah dipahami, diuji, dan dapat dipertanggungjawabkan oleh pembuat.
