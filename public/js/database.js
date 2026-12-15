// database.js
// semua urusan data ada di sini, tersambung ke supabase.
// halaman lain cukup panggil db.namaFungsi()

const NAMA_TOKO = "Wish You WASH Here";
const WA_TOKO = "6281234567890"; // ganti dengan nomor laundry
const JAM_BUKA = "07.00 – 23.00";

const LAYANAN = {
  kering: { nama: "Cuci Kering", harga: 6000, satuan: "kg", hari: 2 },
  setrika: { nama: "Cuci Setrika", harga: 7000, satuan: "kg", hari: 2 },
  express: { nama: "Express 6 Jam", harga: 12000, satuan: "kg", jam: 6 },
  bedcover: { nama: "Bed Cover", harga: 20000, satuan: "pcs", hari: 3 },
};

const STATUS = ["Diterima", "Dicuci", "Disetrika", "Siap Diambil", "Selesai"];
const METODE = ["QRIS", "Tunai", "Transfer"];
const JENIS_PAKAIAN = ["Kaos", "Kemeja", "Celana panjang", "Celana pendek", "Rok", "Jaket", "Pakaian dalam", "Kaos kaki (psg)", "Handuk", "Lainnya"];

const ONGKIR = 5000;
const HARGA_PARFUM = 1000;

// stamp card: 5x cuci selesai = 1 voucher cuci kering gratis maks 8 kg
const STAMP_PER_VOUCHER = 5;
const VOUCHER_MAKS_KG = 8;

// status pesanan online (sebelum jadi nota)
const STATUS_PESANAN = ["Menunggu", "Diterima", "Dijemput", "Diproses"];
const JAM_JEMPUT = ["08.00 – 10.00", "10.00 – 12.00", "13.00 – 15.00", "15.00 – 17.00", "18.00 – 20.00"];

// ---------- bantuan ----------
function rupiah(nilai) {
  return "Rp" + Number(nilai).toLocaleString("id-ID");
}

function angka(nilai) {
  return Number(nilai).toLocaleString("id-ID");
}

function tanggalPanjang(iso) {
  return new Date(iso).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

function tanggalPendek(iso) {
  return new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short" });
}

function jamSaja(iso) {
  return new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}

// yyyy-mm-dd sesuai jam lokal, buat bandingin tanggal
function kunciTanggal(iso) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// 0812xxx -> 62812xxx
function formatWA(nomor) {
  let n = String(nomor).replace(/\D/g, "");
  if (n.startsWith("0")) n = "62" + n.slice(1);
  return n;
}

// 4 angka terakhir no. wa, dipakai buat verifikasi pelanggan
function empatDigit(nomor) {
  return String(nomor).replace(/\D/g, "").slice(-4);
}

function escapeHTML(text) {
  const div = document.createElement("div");
  div.textContent = text ?? "";
  return div.innerHTML;
}

// hitung harga dari data order
function hitungHarga({ layanan, berat, parfum, antar, pakaiVoucher }) {
  const l = LAYANAN[layanan];
  const subtotal = l.harga * berat;
  const biayaParfum = parfum ? HARGA_PARFUM * Math.ceil(berat) : 0;
  const gratisOngkir = l.satuan === "pcs" || berat >= 5;
  const ongkir = antar && !gratisOngkir ? ONGKIR : 0;

  // voucher cuma buat cuci kering, maksimal 8 kg
  const potongan = pakaiVoucher && layanan === "kering" ? l.harga * Math.min(berat, VOUCHER_MAKS_KG) : 0;

  return { subtotal, biayaParfum, ongkir, potongan, total: subtotal + biayaParfum + ongkir - potongan };
}

// ---------- koneksi supabase ----------
const SUPABASE_URL = "https://ymvtpqcwvouhyssogwhz.supabase.co"; 
const SUPABASE_KEY = "sb_publishable_s6nQspONREZ2_FErrqQc0g_FGl4WGQH"; 

const sb = window.supabase && SUPABASE_URL ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;
if (!sb) console.error("Supabase belum diatur: isi SUPABASE_URL dan SUPABASE_KEY di js/database.js");

// kalau supabase kasih error, lempar biar kelihatan di console
function cek({ data, error }) {
  if (error) {
    console.error(error);
    throw new Error(error.message);
  }
  return data;
}

// nama kolom di database (snake_case) <-> di javascript (camelCase)
const KOLOM_ORDER = {
  kode: "kode", nama: "nama", wa: "wa", layanan: "layanan", berat: "berat", parfum: "parfum", antar: "antar",
  pakaiVoucher: "pakai_voucher", items: "items", subtotal: "subtotal", biayaParfum: "biaya_parfum", ongkir: "ongkir",
  potongan: "potongan", total: "total", status: "status", riwayat: "riwayat", bayar: "bayar", pengingat: "pengingat",
  diambil: "diambil", dariPesanan: "dari_pesanan", masuk: "masuk",
};

const KOLOM_PESANAN = {
  kode: "kode", nama: "nama", wa: "wa", layanan: "layanan", perkiraanBerat: "perkiraan_berat", parfum: "parfum",
  cara: "cara", alamat: "alamat", tanggal: "tanggal", jam: "jam", catatan: "catatan", items: "items",
  mintaVoucher: "minta_voucher", status: "status", riwayat: "riwayat", alasanTolak: "alasan_tolak",
  notaKode: "nota_kode", dibuat: "dibuat",
};

function keDb(obj, kolom) {
  const hasil = {};
  for (const [kunci, nilai] of Object.entries(obj)) {
    if (kolom[kunci]) hasil[kolom[kunci]] = nilai;
  }
  return hasil;
}

function dariDb(baris, kolom) {
  if (!baris) return null;
  const hasil = {};
  for (const [kunci, nama] of Object.entries(kolom)) hasil[kunci] = baris[nama];
  return hasil;
}

const orderDariDb = (b) => {
  const o = dariDb(b, KOLOM_ORDER);
  if (o) o.berat = Number(o.berat);
  return o;
};

const pesananDariDb = (b) => {
  const p = dariDb(b, KOLOM_PESANAN);
  if (p) p.perkiraanBerat = Number(p.perkiraanBerat);
  return p;
};

// ---------- fungsi yang dipakai halaman ----------
const db = {
  // ===== order / nota (khusus pemilik) =====
  async semuaOrder() {
    const data = cek(await sb.from("orders").select("*").order("masuk", { ascending: false }));
    return data.map(orderDariDb);
  },

  async cariOrder(kode) {
    const data = cek(await sb.from("orders").select("*").eq("kode", String(kode).trim().toUpperCase()).maybeSingle());
    return orderDariDb(data);
  },

  async tambahOrder(data) {
    const sekarang = new Date().toISOString();
    const baris = keDb(
      {
        ...data,
        ...hitungHarga(data),
        status: "Diterima",
        riwayat: [{ status: "Diterima", waktu: sekarang }],
        pengingat: [],
        diambil: null,
      },
      KOLOM_ORDER
    );
    return orderDariDb(cek(await sb.from("orders").insert(baris).select().single()));
  },

  async ubahOrder(kode, perubahan) {
    const data = cek(await sb.from("orders").update(keDb(perubahan, KOLOM_ORDER)).eq("kode", kode).select().single());
    return orderDariDb(data);
  },

  async majukanStatus(kode) {
    const order = await this.cariOrder(kode);
    const posisi = STATUS.indexOf(order.status);
    if (posisi >= STATUS.indexOf("Siap Diambil")) return order; // selesai lewat serah terima
    const baru = STATUS[posisi + 1];
    return this.ubahOrder(kode, {
      status: baru,
      riwayat: [...order.riwayat, { status: baru, waktu: new Date().toISOString() }],
    });
  },

  async bayar(kode, metode, referensi = "") {
    return this.ubahOrder(kode, {
      bayar: { lunas: true, metode, referensi, waktu: new Date().toISOString() },
    });
  },

  async catatPengingat(kode) {
    const order = await this.cariOrder(kode);
    return this.ubahOrder(kode, { pengingat: [...order.pengingat, new Date().toISOString()] });
  },

  async serahkan(kode, hasilCek, catatan) {
    const order = await this.cariOrder(kode);
    const sekarang = new Date().toISOString();
    return this.ubahOrder(kode, {
      status: "Selesai",
      riwayat: [...order.riwayat, { status: "Selesai", waktu: sekarang }],
      diambil: { waktu: sekarang, cocok: hasilCek, catatan },
    });
  },

  async stampPelanggan(wa) {
    return cek(await sb.rpc("stamp_pelanggan", { p_wa: wa }));
  },

  async resetDemo() {
    cek(await sb.rpc("reset_demo"));
  },

  // ===== pesanan online =====
  async semuaPesanan() {
    const data = cek(await sb.from("pesanan").select("*").order("dibuat", { ascending: false }));
    return data.map(pesananDariDb);
  },

  async cariPesanan(kode) {
    const data = cek(await sb.from("pesanan").select("*").eq("kode", String(kode).trim().toUpperCase()).maybeSingle());
    return pesananDariDb(data);
  },

  async ubahStatusPesanan(kode, status, tambahan = {}) {
    const p = await this.cariPesanan(kode);
    const perubahan = keDb(
      { ...tambahan, status, riwayat: [...p.riwayat, { status, waktu: new Date().toISOString() }] },
      KOLOM_PESANAN
    );
    return pesananDariDb(cek(await sb.from("pesanan").update(perubahan).eq("kode", kode).select().single()));
  },

  // ===== untuk pelanggan (tanpa login, lewat fungsi di database) =====
  async tambahPesanan(data) {
    const kode = cek(await sb.rpc("buat_pesanan", { d: data }));
    return { ...data, kode, status: "Menunggu" };
  },

  // cari pesanan/nota, wajib cocok 4 digit akhir wa
  async lacak(kode, empat) {
    const hasil = cek(await sb.rpc("lacak", { p_kode: kode, p_empat: String(empat).trim() }));
    if (!hasil) return null;
    return {
      jenis: hasil.jenis,
      data: hasil.jenis === "order" ? orderDariDb(hasil.data) : pesananDariDb(hasil.data),
      dariPesanan: hasil.dariPesanan,
      stamp: hasil.stamp,
    };
  },

  // pelanggan bilang "sudah bayar", kasir tinggal cek & konfirmasi
  async laporBayar(kode, empat, metode = "QRIS") {
    return cek(await sb.rpc("lapor_bayar", { p_kode: kode, p_empat: String(empat), p_metode: metode }));
  },

  // ===== login pemilik =====
  async masuk(email, password) {
    const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
    return !error;
  },

  async sesi() {
    const { data } = await sb.auth.getSession();
    const user = data.session?.user;
    return user ? { email: user.email, nama: user.user_metadata?.nama || "Kasir" } : null;
  },

  async keluar() {
    await sb.auth.signOut();
  },

  // dashboard langsung tahu kalau ada pesanan/order berubah
  dengar(callback) {
    sb.channel("perubahan")
      .on("postgres_changes", { event: "*", schema: "public", table: "pesanan" }, (e) => callback("pesanan", e))
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, (e) => callback("orders", e))
      .subscribe();
  },
};
