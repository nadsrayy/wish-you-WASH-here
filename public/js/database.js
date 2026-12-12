// database.js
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

// stamp card: 5x cuci selesai = 1 voucher cuci kering gratis maks 8 kg
const STAMP_PER_VOUCHER = 5;
const VOUCHER_MAKS_KG = 8;

// pelanggan demo buat video, ganti nama & nomornya di sini
// (setelah diubah, klik "Reset Data Demo" di dashboard)
const PELANGGAN_DEMO = [
  { nama: "Nadila", wa: "081246569369" },
  { nama: "Nimo", wa: "0881024140388" }, 
];

// akun demo (nanti diganti supabase auth)
const AKUN_DEMO = { email: "kasir@wywh.id", password: "laundry123", nama: "Kasir WYWH" };

const KUNCI_ORDER = "wywh_order";
const KUNCI_PESANAN = "wywh_pesanan";
const KUNCI_SESI = "wywh_sesi";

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

// hitung stamp pelanggan dari riwayat order (pakai no. wa)
function hitungStamp(orders, wa) {
  const nomor = formatWA(wa);
  const punyaDia = orders.filter((o) => formatWA(o.wa) === nomor);

  // order yang pakai voucher tidak dapat stamp
  const stamp = punyaDia.filter((o) => o.status === "Selesai" && !o.pakaiVoucher).length;
  const voucherDipakai = punyaDia.filter((o) => o.pakaiVoucher).length;

  return {
    stamp,
    terisi: stamp % STAMP_PER_VOUCHER,
    voucher: Math.floor(stamp / STAMP_PER_VOUCHER) - voucherDipakai,
  };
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

function bacaPesanan() {
  const data = localStorage.getItem(KUNCI_PESANAN);
  if (!data) {
    const contoh = buatPesananContoh();
    localStorage.setItem(KUNCI_PESANAN, JSON.stringify(contoh));
    return contoh;
  }
  return JSON.parse(data);
}

function simpanPesanan(list) {
  localStorage.setItem(KUNCI_PESANAN, JSON.stringify(list));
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

  async stampPelanggan(wa) {
    return hitungStamp(bacaSemua(), wa);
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

  // pelanggan bilang "sudah bayar", kasir tinggal cek & konfirmasi
  async laporBayar(kode, metode = "QRIS") {
    const order = await this.cariOrder(kode);
    return this.ubahOrder(kode, {
      bayar: { ...order.bayar, menunggu: { metode, waktu: new Date().toISOString() } },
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
    localStorage.removeItem(KUNCI_PESANAN);
    bacaPesanan();
    return bacaSemua();
  },

  // ---------- pesanan online ----------
  async semuaPesanan() {
    return bacaPesanan().sort((a, b) => new Date(b.dibuat) - new Date(a.dibuat));
  },

  async cariPesanan(kode) {
    return bacaPesanan().find((p) => p.kode === String(kode).trim().toUpperCase()) || null;
  },

  async tambahPesanan(data) {
    const list = bacaPesanan();
    const nomorTerakhir = list.reduce((maks, p) => Math.max(maks, Number(p.kode.split("-")[1])), 0);
    const sekarang = new Date().toISOString();

    const pesanan = {
      ...data,
      kode: "PSN-" + String(nomorTerakhir + 1).padStart(3, "0"),
      dibuat: sekarang,
      status: "Menunggu",
      riwayat: [{ status: "Menunggu", waktu: sekarang }],
      alasanTolak: "",
      notaKode: null,
    };

    list.push(pesanan);
    simpanPesanan(list);
    return pesanan;
  },

  async ubahStatusPesanan(kode, status, tambahan = {}) {
    const list = bacaPesanan();
    const i = list.findIndex((p) => p.kode === kode);
    if (i === -1) return null;
    list[i] = {
      ...list[i],
      ...tambahan,
      status,
      riwayat: [...list[i].riwayat, { status, waktu: new Date().toISOString() }],
    };
    simpanPesanan(list);
    return list[i];
  },

  // cari pesanan/nota milik pelanggan, wajib cocok 4 digit akhir no. wa
  async lacak(kode, empat) {
    kode = String(kode).trim().toUpperCase();
    let data = kode.startsWith("PSN") ? await this.cariPesanan(kode) : await this.cariOrder(kode);
    if (!data || empatDigit(data.wa) !== String(empat).trim()) return null;

    // pesanan yang sudah diproses langsung tampilkan notanya
    if (kode.startsWith("PSN") && data.notaKode) {
      return { jenis: "order", data: await this.cariOrder(data.notaKode), dariPesanan: data.kode };
    }
    return { jenis: kode.startsWith("PSN") ? "pesanan" : "order", data };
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
function buatPesananContoh() {
  const lalu = (jam) => new Date(Date.now() - jam * 3600000).toISOString();
  const besok = new Date(Date.now() + 86400000);
  const tglBesok = `${besok.getFullYear()}-${String(besok.getMonth() + 1).padStart(2, "0")}-${String(besok.getDate()).padStart(2, "0")}`;

  const pengirim = PELANGGAN_DEMO[1].wa ? PELANGGAN_DEMO[1] : PELANGGAN_DEMO[0];

  return [
    {
      kode: "PSN-003", dibuat: lalu(0.5), nama: pengirim.nama, wa: pengirim.wa,
      layanan: "kering", perkiraanBerat: 6, parfum: false, cara: "jemput",
      alamat: "Jl. Contoh Demo No. 9", tanggal: tglBesok, jam: JAM_JEMPUT[2], catatan: "Tolong pisah baju putih",
      items: [{ jenis: "Kaos", qty: 10 }, { jenis: "Celana pendek", qty: 4 }, { jenis: "Handuk", qty: 2 }], mintaVoucher: false,
      status: "Menunggu", riwayat: [{ status: "Menunggu", waktu: lalu(0.5) }], alasanTolak: "", notaKode: null,
    },
    {
      kode: "PSN-001", dibuat: lalu(1), nama: "Wulan", wa: "081234500011",
      layanan: "setrika", perkiraanBerat: 5, parfum: true, cara: "jemput",
      alamat: "Jl. Melati No. 12, dekat masjid", tanggal: tglBesok, jam: JAM_JEMPUT[1], catatan: "Ada 1 jaket tebal",
      items: [{ jenis: "Kaos", qty: 8 }, { jenis: "Celana panjang", qty: 4 }, { jenis: "Jaket", qty: 1 }], mintaVoucher: false,
      status: "Menunggu", riwayat: [{ status: "Menunggu", waktu: lalu(1) }], alasanTolak: "", notaKode: null,
    },
    {
      kode: "PSN-002", dibuat: lalu(3), nama: "Reza", wa: "081234500012",
      layanan: "express", perkiraanBerat: 2, parfum: false, cara: "antar",
      alamat: "", tanggal: tglBesok, jam: JAM_JEMPUT[0], catatan: "",
      items: [{ jenis: "Kemeja", qty: 4 }, { jenis: "Celana panjang", qty: 2 }], mintaVoucher: false,
      status: "Diterima", riwayat: [{ status: "Menunggu", waktu: lalu(3) }, { status: "Diterima", waktu: lalu(2) }], alasanTolak: "", notaKode: null,
    },
  ];
}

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

  // riwayat lama rina (4x selesai) buat demo stamp card
  const lama = (no, hari, layanan, berat, items) => ({
    kode: "WYW-" + String(no).padStart(3, "0"), nama: "Rina", wa: "081234500001", layanan, berat, parfum: false, antar: false,
    items, masuk: lalu(hari, 2), status: "Selesai",
    riwayat: [{ status: "Diterima", waktu: lalu(hari, 2) }, { status: "Selesai", waktu: lalu(hari - 2, 1) }],
    bayar: { lunas: true, metode: "Tunai", referensi: "", waktu: lalu(hari - 2, 1) },
    diambil: { waktu: lalu(hari - 2, 1), cocok: true, catatan: "" },
  });
  contoh.push(
    lama(8, 40, "kering", 4, [{ jenis: "Kaos", qty: 10 }, { jenis: "Celana pendek", qty: 3 }]),
    lama(9, 30, "setrika", 3, [{ jenis: "Kemeja", qty: 5 }, { jenis: "Rok", qty: 2 }]),
    lama(10, 20, "kering", 5, [{ jenis: "Kaos", qty: 12 }, { jenis: "Handuk", qty: 2 }]),
    lama(11, 10, "setrika", 3.5, [{ jenis: "Kemeja", qty: 4 }, { jenis: "Celana panjang", qty: 3 }])
  );

  // pelanggan demo 1: sudah 4 stamp, cucian siap diambil & belum bayar
  // jadi bisa demo: kirim pengingat -> bayar qris -> serahkan -> dapat voucher
  const demo = PELANGGAN_DEMO[0];
  if (demo.wa) {
    contoh.push({
      kode: "WYW-012", nama: demo.nama, wa: demo.wa, layanan: "setrika", berat: 4, parfum: true, antar: false,
      items: [{ jenis: "Kemeja", qty: 5 }, { jenis: "Kaos", qty: 6 }, { jenis: "Celana panjang", qty: 3 }, { jenis: "Kaos kaki (psg)", qty: 2 }],
      masuk: lalu(2, 1), status: "Siap Diambil",
      riwayat: [{ status: "Diterima", waktu: lalu(2, 1) }, { status: "Dicuci", waktu: lalu(1, 8) }, { status: "Disetrika", waktu: lalu(1, 2) }, { status: "Siap Diambil", waktu: lalu(0, 3) }],
      bayar: { lunas: false, metode: null, referensi: "", waktu: null },
    });
    [50, 38, 25, 12].forEach((hari, i) => {
      contoh.push({
        ...lama(13 + i, hari, i % 2 ? "kering" : "setrika", 3 + i, [{ jenis: "Kaos", qty: 6 + i }, { jenis: "Celana panjang", qty: 2 }]),
        nama: demo.nama,
        wa: demo.wa,
      });
    });
  }

  // lengkapi harga & field yang belum ada
  return contoh.map((o) => ({ pengingat: [], diambil: null, ...o, ...hitungHarga(o) }));
}
