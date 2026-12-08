// db.js
// semua urusan data ada di sini.
// sekarang masih pakai localStorage (mode demo),
// nanti tinggal ganti isi fungsi-fungsinya ke supabase.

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

// akun demo (nanti diganti supabase auth)
const AKUN_DEMO = { email: "kasir@wywh.id", password: "laundry123", nama: "Kasir WYWH" };

const KUNCI_ORDER = "wywh_order";
const KUNCI_SESI = "wywh_sesi";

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

function escapeHTML(text) {
  const div = document.createElement("div");
  div.textContent = text ?? "";
  return div.innerHTML;
}

// hitung harga dari data order
function hitungHarga({ layanan, berat, parfum, antar }) {
  const l = LAYANAN[layanan];
  const subtotal = l.harga * berat;
  const biayaParfum = parfum ? HARGA_PARFUM * Math.ceil(berat) : 0;
  const gratisOngkir = l.satuan === "pcs" || berat >= 5;
  const ongkir = antar && !gratisOngkir ? ONGKIR : 0;
  return { subtotal, biayaParfum, ongkir, total: subtotal + biayaParfum + ongkir };
}

// ---------- penyimpanan ----------
function bacaSemua() {
  const data = localStorage.getItem(KUNCI_ORDER);
  if (!data) {
    const contoh = buatDataContoh();
    localStorage.setItem(KUNCI_ORDER, JSON.stringify(contoh));
    return contoh;
  }
  return JSON.parse(data);
}

function simpanSemua(orders) {
  localStorage.setItem(KUNCI_ORDER, JSON.stringify(orders));
}

// ---------- fungsi yang dipakai halaman ----------
// sengaja dibuat async biar nanti gampang diganti ke supabase
const db = {
  async semuaOrder() {
    return bacaSemua().sort((a, b) => new Date(b.masuk) - new Date(a.masuk));
  },

  async cariOrder(kode) {
    return bacaSemua().find((o) => o.kode === String(kode).trim().toUpperCase()) || null;
  },

  async tambahOrder(data) {
    const orders = bacaSemua();
    const nomorTerakhir = orders.reduce((maks, o) => Math.max(maks, Number(o.kode.split("-")[1])), 0);
    const sekarang = new Date().toISOString();

    const order = {
      ...data,
      kode: "WYW-" + String(nomorTerakhir + 1).padStart(3, "0"),
      masuk: sekarang,
      status: "Diterima",
      riwayat: [{ status: "Diterima", waktu: sekarang }],
      ...hitungHarga(data),
      pengingat: [],
      diambil: null,
    };

    orders.push(order);
    simpanSemua(orders);
    return order;
  },

  async ubahOrder(kode, perubahan) {
    const orders = bacaSemua();
    const i = orders.findIndex((o) => o.kode === kode);
    if (i === -1) return null;
    orders[i] = { ...orders[i], ...perubahan };
    simpanSemua(orders);
    return orders[i];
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

  async resetDemo() {
    localStorage.removeItem(KUNCI_ORDER);
    return bacaSemua();
  },

  // login demo
  async masuk(email, password) {
    if (email.trim().toLowerCase() === AKUN_DEMO.email && password === AKUN_DEMO.password) {
      localStorage.setItem(KUNCI_SESI, JSON.stringify({ email: AKUN_DEMO.email, nama: AKUN_DEMO.nama }));
      return true;
    }
    return false;
  },

  sesi() {
    const data = localStorage.getItem(KUNCI_SESI);
    return data ? JSON.parse(data) : null;
  },

  keluar() {
    localStorage.removeItem(KUNCI_SESI);
  },
};

// ---------- data contoh ----------
function buatDataContoh() {
  // jam relatif dari sekarang, biar data contoh selalu "baru"
  const lalu = (hari, jam = 0) => {
    const d = new Date();
    d.setDate(d.getDate() - hari);
    d.setHours(d.getHours() - jam);
    return d.toISOString();
  };

  const contoh = [
    {
      kode: "WYW-001", nama: "Rina", wa: "081234500001", layanan: "setrika", berat: 3.5, parfum: false, antar: false,
      items: [{ jenis: "Kaos", qty: 6 }, { jenis: "Celana panjang", qty: 3 }, { jenis: "Kemeja", qty: 2 }, { jenis: "Kaos kaki (psg)", qty: 4 }],
      masuk: lalu(2, 3), status: "Siap Diambil",
      riwayat: [{ status: "Diterima", waktu: lalu(2, 3) }, { status: "Dicuci", waktu: lalu(2, 1) }, { status: "Disetrika", waktu: lalu(1, 5) }, { status: "Siap Diambil", waktu: lalu(0, 4) }],
      bayar: { lunas: true, metode: "QRIS", referensi: "QR-77812", waktu: lalu(0, 2) },
    },
    {
      kode: "WYW-002", nama: "Budi", wa: "081234500002", layanan: "kering", berat: 5, parfum: true, antar: true,
      items: [{ jenis: "Kaos", qty: 10 }, { jenis: "Celana pendek", qty: 4 }, { jenis: "Handuk", qty: 2 }, { jenis: "Pakaian dalam", qty: 6 }],
      masuk: lalu(0, 5), status: "Dicuci",
      riwayat: [{ status: "Diterima", waktu: lalu(0, 5) }, { status: "Dicuci", waktu: lalu(0, 3) }],
      bayar: { lunas: false, metode: null, referensi: "", waktu: null },
    },
    {
      kode: "WYW-003", nama: "Sari", wa: "081234500003", layanan: "bedcover", berat: 2, parfum: false, antar: false,
      items: [{ jenis: "Lainnya", qty: 2 }],
      masuk: lalu(1, 2), status: "Disetrika",
      riwayat: [{ status: "Diterima", waktu: lalu(1, 2) }, { status: "Dicuci", waktu: lalu(1, 1) }, { status: "Disetrika", waktu: lalu(0, 6) }],
      bayar: { lunas: true, metode: "Tunai", referensi: "", waktu: lalu(1, 2) },
    },
    {
      kode: "WYW-004", nama: "Dimas", wa: "081234500004", layanan: "express", berat: 2.5, parfum: false, antar: false,
      items: [{ jenis: "Kemeja", qty: 5 }, { jenis: "Celana panjang", qty: 2 }],
      masuk: lalu(0, 2), status: "Diterima",
      riwayat: [{ status: "Diterima", waktu: lalu(0, 2) }],
      bayar: { lunas: true, metode: "Transfer", referensi: "TRF-BCA-0912", waktu: lalu(0, 2) },
    },
    {
      kode: "WYW-005", nama: "Ayu", wa: "081234500005", layanan: "setrika", berat: 4, parfum: true, antar: false,
      items: [{ jenis: "Kaos", qty: 8 }, { jenis: "Rok", qty: 3 }, { jenis: "Jaket", qty: 1 }],
      masuk: lalu(3, 1), status: "Selesai",
      riwayat: [{ status: "Diterima", waktu: lalu(3, 1) }, { status: "Dicuci", waktu: lalu(3, 0) }, { status: "Disetrika", waktu: lalu(2, 4) }, { status: "Siap Diambil", waktu: lalu(1, 6) }, { status: "Selesai", waktu: lalu(0, 1) }],
      bayar: { lunas: true, metode: "QRIS", referensi: "QR-77790", waktu: lalu(0, 1) },
      diambil: { waktu: lalu(0, 1), cocok: true, catatan: "" },
    },
    {
      kode: "WYW-006", nama: "Fajar", wa: "081234500006", layanan: "kering", berat: 6, parfum: false, antar: true,
      items: [{ jenis: "Kaos", qty: 12 }, { jenis: "Celana pendek", qty: 5 }, { jenis: "Handuk", qty: 3 }],
      masuk: lalu(2, 6), status: "Siap Diambil",
      riwayat: [{ status: "Diterima", waktu: lalu(2, 6) }, { status: "Dicuci", waktu: lalu(2, 4) }, { status: "Disetrika", waktu: lalu(1, 3) }, { status: "Siap Diambil", waktu: lalu(1, 1) }],
      bayar: { lunas: false, metode: null, referensi: "", waktu: null },
    },
    {
      kode: "WYW-007", nama: "Lestari", wa: "081234500007", layanan: "setrika", berat: 3, parfum: false, antar: false,
      items: [{ jenis: "Kemeja", qty: 4 }, { jenis: "Rok", qty: 2 }, { jenis: "Kaos", qty: 3 }],
      masuk: lalu(4, 2), status: "Selesai",
      riwayat: [{ status: "Diterima", waktu: lalu(4, 2) }, { status: "Dicuci", waktu: lalu(4, 0) }, { status: "Disetrika", waktu: lalu(3, 3) }, { status: "Siap Diambil", waktu: lalu(2, 5) }, { status: "Selesai", waktu: lalu(1, 4) }],
      bayar: { lunas: true, metode: "Tunai", referensi: "", waktu: lalu(1, 4) },
      diambil: { waktu: lalu(1, 4), cocok: true, catatan: "" },
    },
  ];

  // lengkapi harga & field yang belum ada
  return contoh.map((o) => ({ pengingat: [], diambil: null, ...o, ...hitungHarga(o) }));
}
