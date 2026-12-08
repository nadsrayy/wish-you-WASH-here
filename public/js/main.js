// menu hp
function toggleMenu() {
  const menu = document.getElementById("mobileMenu");
  const btn = document.getElementById("menuToggle");

  menu.classList.toggle("active");
  btn.classList.toggle("open");
}

// navbar kecil + tombol ke atas
window.addEventListener("scroll", () => {
  document.getElementById("navbar").classList.toggle("scrolled", window.scrollY > 40);
  document.getElementById("backTop").classList.toggle("show", window.scrollY > 600);
});

// menu aktif sesuai section
const navLinks = document.querySelectorAll(".nav-link");

const sectionObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;

      navLinks.forEach((link) => {
        link.classList.toggle("active", link.getAttribute("href") === "#" + entry.target.id);
      });
    });
  },
  { rootMargin: "-45% 0px -50% 0px" }
);

navLinks.forEach((link) => {
  const section = document.querySelector(link.getAttribute("href"));
  if (section) sectionObserver.observe(section);
});

// data contoh (nanti ambil dari database)
const statusList = ["Diterima", "Dicuci", "Disetrika", "Siap Diambil", "Selesai"];

const orders = {
  "WYW-001": { nama: "Rina", item: 15, berat: 3.5, layanan: "Cuci Setrika", status: "Siap Diambil" },
  "WYW-002": { nama: "Budi", item: 22, berat: 5, layanan: "Cuci Kering", status: "Dicuci" },
  "WYW-003": { nama: "Sari", item: 2, berat: 0, layanan: "Bed Cover", status: "Disetrika" },
};

// cek status cucian
function fillNota(nota) {
  document.getElementById("notaInput").value = nota;
  checkStatus();
}

function checkStatus(e) {
  if (e) e.preventDefault();

  const nota = document.getElementById("notaInput").value.trim().toUpperCase();
  const hasil = document.getElementById("statusResult");
  const order = orders[nota];

  if (!order) {
    hasil.innerHTML = `<p class="status-error">Nota "${escapeHTML(nota)}" tidak ditemukan.</p>`;
    return;
  }

  const posisi = statusList.indexOf(order.status);

  const timeline = statusList
    .map((s, i) => {
      let kelas = "";
      if (i < posisi) kelas = "done";
      if (i === posisi) kelas = "current";
      return `<li class="${kelas}">${s}</li>`;
    })
    .join("");

  const berat = order.berat > 0 ? ` · ${order.berat} kg` : "";

  hasil.innerHTML = `
    <div class="status-card">
      <h3>${nota} · ${order.status}</h3>
      <p>Halo ${order.nama}! ${order.layanan}, ${order.item} item${berat}.</p>
      <ol class="timeline">${timeline}</ol>
    </div>
  `;
}

// biar input user tidak dibaca sebagai html
function escapeHTML(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// animasi muncul saat scroll
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("show");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.15 }
);

document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

// ---------- hitung & jemput ----------
const nomorWA = "6281234567890"; // ganti dengan nomor laundry

const layanan = {
  kering: { nama: "Cuci Kering", harga: 6000, satuan: "kg", hari: 2 },
  setrika: { nama: "Cuci Setrika", harga: 7000, satuan: "kg", hari: 2 },
  express: { nama: "Express 6 Jam", harga: 12000, satuan: "kg", jam: 6 },
  bedcover: { nama: "Bed Cover", harga: 25000, satuan: "pcs", hari: 3 },
};

const ongkirJemput = 5000;
const hargaParfum = 1000;

const form = document.getElementById("hitungForm");

function rupiah(nilai) {
  return "Rp" + nilai.toLocaleString("id-ID");
}

// 4.5 jadi "4,5"
function angka(nilai) {
  return nilai.toLocaleString("id-ID");
}

function layananDipilih() {
  return layanan[form.querySelector('input[name="layanan"]:checked').value];
}

function ubahJumlah(arah) {
  const input = document.getElementById("jumlah");
  const step = layananDipilih().satuan === "kg" ? 0.5 : 1;
  const baru = Number(input.value) + arah * step;
  input.value = Math.min(50, Math.max(1, baru));
  hitung();
}

function hitung() {
  const pilih = layananDipilih();
  const input = document.getElementById("jumlah");
  const antar = document.getElementById("antarJemput").checked;
  const parfum = document.getElementById("parfum").checked;

  // bed cover dihitung per buah, jadi dibulatkan
  if (pilih.satuan === "pcs") input.value = Math.max(1, Math.round(input.value));
  const jumlah = Math.max(1, Number(input.value) || 1);

  document.getElementById("satuan").textContent = pilih.satuan;
  document.getElementById("jemputBox").hidden = !antar;

  // field jemput wajib diisi kalau antar-jemput dicentang
  ["nama", "alamat", "tanggal"].forEach((id) => (document.getElementById(id).required = antar));

  let total = pilih.harga * jumlah;
  let rincian = `<li><span>${pilih.nama} · ${angka(jumlah)} ${pilih.satuan}</span><span>${rupiah(pilih.harga * jumlah)}</span></li>`;

  if (parfum) {
    const biaya = hargaParfum * Math.ceil(jumlah);
    total += biaya;
    rincian += `<li><span>Parfum premium</span><span>${rupiah(biaya)}</span></li>`;
  }

  if (antar) {
    const gratis = pilih.satuan === "pcs" || jumlah >= 5;
    if (gratis) {
      rincian += `<li><span>Antar-jemput</span><span class="gratis">Gratis</span></li>`;
    } else {
      total += ongkirJemput;
      rincian += `<li><span>Antar-jemput</span><span>${rupiah(ongkirJemput)}</span></li>`;
    }
  }

  document.getElementById("total").textContent = rupiah(total);
  document.getElementById("rincian").innerHTML = rincian;
  document.getElementById("selesai").textContent = perkiraanSelesai(pilih);
  document.getElementById("tombolWA").textContent = antar ? "Pesan Jemput via WhatsApp" : "Tanya via WhatsApp";

  return { pilih, jumlah, total, antar, parfum };
}

function perkiraanSelesai(pilih) {
  const jadi = new Date();

  if (pilih.jam) {
    jadi.setHours(jadi.getHours() + pilih.jam);
    // lewat jam tutup, jadi besok pagi
    if (jadi.getHours() >= 21 || jadi.getHours() < 7) {
      if (jadi.getHours() >= 21) jadi.setDate(jadi.getDate() + 1);
      jadi.setHours(10, 0);
    }
    const jam = jadi.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
    return `${jadi.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "short" })}, ${jam}`;
  }

  jadi.setDate(jadi.getDate() + pilih.hari);
  return jadi.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "short" });
}

function kirimWA(e) {
  e.preventDefault();
  const h = hitung();

  const tambahan = [h.antar ? "Antar-jemput" : "", h.parfum ? "Parfum premium" : ""].filter(Boolean).join(", ") || "-";

  let pesan =
    `Halo Wish You WASH Here, saya mau laundry.\n\n` +
    `Layanan: ${h.pilih.nama}\n` +
    `Perkiraan: ${angka(h.jumlah)} ${h.pilih.satuan}\n` +
    `Tambahan: ${tambahan}\n` +
    `Estimasi: ${rupiah(h.total)}`;

  if (h.antar) {
    const tgl = new Date(document.getElementById("tanggal").value);
    pesan +=
      `\n\nJemput:\n` +
      `Nama: ${document.getElementById("nama").value}\n` +
      `Alamat: ${document.getElementById("alamat").value}\n` +
      `Waktu: ${tgl.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" })}, ${document.getElementById("jam").value}`;
  }

  window.open(`https://wa.me/${nomorWA}?text=${encodeURIComponent(pesan)}`, "_blank");
}

// tanggal jemput paling cepat hari ini
const hariIni = new Date();
document.getElementById("tanggal").min = new Date(hariIni.getTime() - hariIni.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

form.addEventListener("input", hitung);
form.addEventListener("change", (e) => {
  // ganti layanan, jumlah balik ke awal
  if (e.target.name === "layanan") {
    document.getElementById("jumlah").value = layananDipilih().satuan === "pcs" ? 1 : 4;
  }
  hitung();
});
hitung();

// ---------- label baju ----------
const labelInfo = {
  cuci30: {
    gambar: "cuci-30.svg",
    judul: "Cuci maksimal 30°C",
    arti: "Boleh dicuci mesin dengan air dingin atau hangat, maksimal 30°C.",
    tips: "Kami cuci dengan air dingin dan putaran lembut.",
  },
  janganCuci: {
    gambar: "jangan-cuci.svg",
    judul: "Jangan dicuci air",
    arti: "Bahan bisa rusak atau menyusut kalau terkena air.",
    tips: "Biasanya untuk jas atau bahan wol. Tanyakan ke kasir untuk perawatan khusus.",
  },
  pemutih: {
    gambar: "boleh-pemutih.svg",
    judul: "Boleh pakai pemutih",
    arti: "Aman memakai pemutih jika perlu, biasanya untuk kain putih.",
    tips: "Pemutih hanya dipakai kalau kamu minta, misalnya untuk seragam putih.",
  },
  janganPemutih: {
    gambar: "jangan-pemutih.svg",
    judul: "Jangan pakai pemutih",
    arti: "Pemutih bisa membuat warna pudar atau kain berlubang.",
    tips: "Baju berwarna kami pisahkan dan cuci tanpa pemutih.",
  },
  setrikaRendah: {
    gambar: "setrika-rendah.svg",
    judul: "Setrika suhu rendah",
    arti: "Satu titik berarti suhu rendah, sekitar 110°C. Cocok untuk bahan sintetis.",
    tips: "Kami atur suhu setrika sesuai jumlah titik di label.",
  },
  janganSetrika: {
    gambar: "jangan-setrika.svg",
    judul: "Jangan disetrika",
    arti: "Panas setrika bisa melelehkan atau merusak sablon dan bahan.",
    tips: "Baju seperti ini cukup kami lipat rapi tanpa disetrika.",
  },
  pengering: {
    gambar: "pengering-mesin.svg",
    judul: "Boleh pengering mesin",
    arti: "Aman dikeringkan dengan mesin pengering (dryer).",
    tips: "Jadi lebih cepat kering, cocok untuk layanan express.",
  },
  dryClean: {
    gambar: "dry-clean.svg",
    judul: "Dry clean",
    arti: "Dibersihkan dengan pelarut khusus, bukan air.",
    tips: "Untuk bahan seperti ini, hubungi kami dulu lewat WhatsApp.",
  },
};

function pilihLabel(tombol, kode, geser = true) {
  document.querySelectorAll(".label-btn").forEach((b) => b.classList.remove("active"));
  tombol.classList.add("active");

  const info = labelInfo[kode];
  document.getElementById("labelInfo").innerHTML = `
    <img src="assets/img/label/${info.gambar}" alt="" />
    <h3>${info.judul}</h3>
    <p>${info.arti}</p>
    <p class="label-tip"><b>Di Wish You WASH Here:</b> ${info.tips}</p>
  `;

  // di hp kotak info ada di bawah, jadi digeser ke sana
  if (geser && window.innerWidth < 920) {
    document.getElementById("labelInfo").scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
}

pilihLabel(document.querySelector(".label-btn"), "cuci30", false);
