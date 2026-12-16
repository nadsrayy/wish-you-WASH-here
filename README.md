# Wish You WASH Here 🫧

> Web aplikasi laundry modern untuk UMKM: jumlah pakaian tercatat, nota dikirim ke WhatsApp, status cucian bisa dicek kapan saja, dan pemilik punya dashboard rekap pembayaran harian.

**Karya untuk Web Application Competition TECHCOMFEST 2027**
Sub-Tema 2: *Economy & Digital Empowerment (UMKM/Ekonomi Kreatif)* · SDG 8 (Decent Work and Economic Growth)

🔗 **Demo:** https://wish-you-wash-here-gold.vercel.app · 🎬 **Video:** (menyusul)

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
| `pesan.html` | Pelanggan | Pesan laundry tanpa akun: dijemput atau antar sendiri |
| `nota.html` | Pelanggan | Lacak pesanan/nota (kode + 4 digit akhir WA), bayar QRIS/transfer jarak jauh |
| `login.html` | Pemilik / kasir | Masuk ke dashboard |
| `dashboard.html` | Pemilik / kasir | Ringkasan, pesanan masuk, order baru, daftar order, serah terima + cek jumlah, rekap harian |

## Alur Pesan Online
1. Pelanggan isi form di `pesan.html` → dapat kode **PSN-xxx**
2. Pemilik terima / tolak di menu **Pesanan Masuk** → pelanggan dikabari lewat WhatsApp
3. Cucian dijemput, lalu di outlet diklik **Proses** → ditimbang & dihitung per item → terbit nota **WYW-xxx**
4. Pelanggan buka link yang sama, sekarang tampil nota lengkap → bisa **bayar QRIS / transfer** dari HP
5. Pemilik konfirmasi pembayaran → tercatat di rekap harian

## Akun & Data Demo
- Login pemilik: `kasir@wywh.id` / `laundry123`
- Lacak contoh: `WYW-002` + `0002`, atau `PSN-001` + `0011`

> Data tersimpan di Supabase. Tombol **Reset Data Demo** di dashboard mengembalikan data contoh.

## Keamanan Data
- Pelanggan **tidak bisa membaca tabel** secara langsung (Row Level Security aktif).
- Pelanggan hanya bisa memanggil 3 fungsi database: kirim pesanan, lacak, dan lapor bayar. Lacak & lapor bayar wajib **kode + 4 digit akhir WhatsApp**.
- Semua data pesanan dicek ulang di database (layanan, jumlah pakaian, tanggal), bukan cuma di browser.
- Dashboard hanya bisa dibuka pemilik yang login lewat Supabase Auth. Pendaftaran akun baru dimatikan.
- Kunci yang ada di `js/database.js` adalah *anon key* yang memang dibuat untuk publik. *Service role key* tidak pernah dipakai di frontend maupun di repo.

## Teknologi
| Bagian | Teknologi |
|---|---|
| Frontend | HTML5, CSS3, JavaScript (vanilla) |
| Backend & Database | Supabase: PostgreSQL, Row Level Security, fungsi SQL (`supabase/schema.sql`), Realtime |
| Login pemilik | Supabase Auth |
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
├── supabase/        ← BACKEND: skema database, keamanan & fungsi (SQL)
│   ├── schema.sql   ← tabel, RLS, fungsi lacak/pesan/bayar
│   └── seed.sql     ← data contoh + fungsi reset_demo()
├── docs/            ← dokumen perencanaan & desain
├── .env.example     ← daftar variabel rahasia (tanpa nilai)
├── vercel.json
└── README.md
```

## Menyiapkan Database
1. Buat project di [supabase.com](https://supabase.com).
2. SQL Editor → jalankan `supabase/schema.sql`, lalu `supabase/seed.sql`.
3. Authentication → Users → buat akun pemilik. Matikan *Allow new users to sign up*.
4. Isi `SUPABASE_URL` dan `SUPABASE_KEY` (anon/publishable) di `public/js/database.js`.

## Menjalankan di Komputer Sendiri
1. Clone repo: `git clone https://github.com/nadsrayy/wish-you-WASH-here.git`
2. Buka folder di VS Code.
3. Install ekstensi **Live Server**.
4. Klik kanan `public/index.html` → **Open with Live Server**.

## Kredit Aset
- Font: Google Fonts (SIL Open Font License)
- Ikon: Font Awesome Free (CC BY 4.0 / SIL OFL / MIT)
- Ilustrasi laundry dan logo mesin cuci (favicon): Canva Elements
- Nota dan animasi loading dibuat sendiri dengan CSS

## Penggunaan AI
AI digunakan sebagai asisten pemrograman. Seluruh kode telah dipahami, diuji, dan dapat dipertanggungjawabkan oleh pembuat.
