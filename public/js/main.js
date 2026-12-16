// menu hp
function toggleMenu(buka) {
  const menu = document.getElementById("mobileMenu");
  const btn = document.getElementById("menuToggle");
  const aktif = menu.classList.toggle("active", buka);

  btn.classList.toggle("open", aktif);
  btn.setAttribute("aria-expanded", aktif);
}

// klik di luar menu / tekan esc = tutup
document.addEventListener("click", (e) => {
  if (!e.target.closest("#mobileMenu, #menuToggle")) toggleMenu(false);
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") toggleMenu(false);
});

// loading awal
const preloader = document.getElementById("preloader");

// tunggu font logo kebuka dulu biar ga sempet pake font biasa
const fontLogo = document.fonts ? document.fonts.load('1em "Bagel Fat One"') : Promise.resolve();
const tandaiFont = () => document.documentElement.classList.add("font-siap");
fontLogo.then(tandaiFont, tandaiFont);
setTimeout(tandaiFont, 2000);

function selesaiLoading() {
  if (document.body.classList.contains("siap")) return;

  document.body.classList.add("siap");
  mulaiAnimasi();

  try {
    sessionStorage.setItem("wywh_intro", "1");
  } catch (e) {}

  if (preloader) setTimeout(() => preloader.remove(), 1000);
}

if (!preloader || document.documentElement.classList.contains("tanpa-intro")) {
  selesaiLoading();
} else {
  const mulai = Date.now();

  // minimal 2 detik biar logonya kelihatan
  window.addEventListener("load", () => {
    fontLogo.finally(() => setTimeout(selesaiLoading, Math.max(1000, 2000 - (Date.now() - mulai))));
  });
  // jaga-jaga kalau internet lemot
  setTimeout(selesaiLoading, 4500);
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

// data diambil dari database.js
const statusList = STATUS;

// cek status cucian
function fillNota(nota, empat) {
  document.getElementById("notaInput").value = nota;
  document.getElementById("empatInput").value = empat;
  checkStatus();
}

async function checkStatus(e) {
  if (e) e.preventDefault();

  const nota = document.getElementById("notaInput").value.trim().toUpperCase();
  const empat = document.getElementById("empatInput").value.trim();
  const hasil = document.getElementById("statusResult");
  const ketemu = await db.lacak(nota, empat);

  if (!ketemu) {
    hasil.innerHTML = `<p class="status-error">Kode atau 4 digit WhatsApp tidak cocok.</p>`;
    return;
  }

  // pesanan yang belum ditimbang, belum punya nota
  if (ketemu.jenis === "pesanan") {
    const p = ketemu.data;
    hasil.innerHTML = `
      <div class="status-card">
        <h3>${p.kode} · ${p.status === "Menunggu" ? "Menunggu konfirmasi" : p.status}</h3>
        <p>Halo ${escapeHTML(p.nama)}! Pesananmu ${p.cara === "jemput" ? "dijadwalkan dijemput" : "menunggu diantar ke outlet"} ${tanggalPendek(p.tanggal + "T12:00:00")}, ${p.jam}.</p>
        <a href="nota.html?kode=${p.kode}&t=${empat}" class="nota-link">Lihat detail pesanan <i class="fa-solid fa-arrow-right"></i></a>
      </div>
    `;
    return;
  }

  const order = ketemu.data;

  const posisi = statusList.indexOf(order.status);

  const timeline = statusList
    .map((s, i) => {
      let kelas = "";
      if (i < posisi) kelas = "done";
      if (i === posisi) kelas = "current";
      return `<li class="${kelas}">${s}</li>`;
    })
    .join("");

  const l = LAYANAN[order.layanan];
  const jumlahItem = order.items.reduce((jml, i) => jml + i.qty, 0);

  hasil.innerHTML = `
    <div class="status-card">
      <h3>${order.kode} · ${order.status}</h3>
      <p>Halo ${escapeHTML(order.nama)}! ${l.nama}, ${jumlahItem} item · ${angka(order.berat)} ${l.satuan}.</p>
      <ol class="timeline">${timeline}</ol>
      <a href="nota.html?kode=${order.kode}&t=${empat}" class="nota-link">Lihat nota lengkap <i class="fa-solid fa-arrow-right"></i></a>
    </div>
  `;
}

// biar input user ga dibaca sebagai html
function escapeHTML(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// animasi muncul saat scroll (mirip aos)
function mulaiAnimasi() {
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("show");
        revealObserver.unobserve(entry.target);
      });
    },
    { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
  );

  document.querySelectorAll(".reveal").forEach((el) => {
    // yang satu baris muncul gantian
    const saudara = [...el.parentElement.children].filter((x) => x.classList.contains("reveal"));
    const urutan = Math.min(saudara.indexOf(el), 4);
    el.style.setProperty("--delay", urutan * 0.12 + "s");

    // selesai muncul, balikin ke normal biar efek hover ga telat
    el.addEventListener("transitionend", function beres(e) {
      if (e.target !== el || e.propertyName !== "transform") return;
      el.classList.remove("reveal", "show");
      el.style.removeProperty("--delay");
      el.removeEventListener("transitionend", beres);
    });

    revealObserver.observe(el);
  });
}

// hitung & jemput
// harga, ongkir, dan nomor wa ada di database.js
const nomorWA = WA_TOKO;
const layanan = LAYANAN;
const ongkirJemput = ONGKIR;
const hargaParfum = HARGA_PARFUM;

const form = document.getElementById("hitungForm");

function kodeLayanan() {
  return form.querySelector('input[name="layanan"]:checked').value;
}

function layananDipilih() {
  return layanan[kodeLayanan()];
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

  return { pilih, jumlah, total, antar, parfum };
}

function perkiraanSelesai(pilih) {
  const jadi = new Date();

  if (pilih.jam) {
    jadi.setHours(jadi.getHours() + pilih.jam);
    // lewat jam tutup, jadi besok pagi
    if (jadi.getHours() >= 23 || jadi.getHours() < 7) {
      if (jadi.getHours() >= 23) jadi.setDate(jadi.getDate() + 1);
      jadi.setHours(10, 0);
    }
    const jam = jadi.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
    return `${jadi.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "short" })}, ${jam}`;
  }

  jadi.setDate(jadi.getDate() + pilih.hari);
  return jadi.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "short" });
}

// lanjut ke halaman pesan, pilihan di kalkulator ikut terbawa
function lanjutPesan(e) {
  e.preventDefault();
  const h = hitung();
  const data = new URLSearchParams({
    layanan: kodeLayanan(),
    berat: h.jumlah,
    parfum: h.parfum ? 1 : 0,
    cara: h.antar ? "jemput" : "antar",
  });
  location.href = "pesan.html?" + data;
}

function tanyaWA() {
  const h = hitung();
  const pesan =
    `Halo ${NAMA_TOKO}, saya mau tanya.\n\n` +
    `Layanan: ${h.pilih.nama}\n` +
    `Perkiraan: ${angka(h.jumlah)} ${h.pilih.satuan}\n` +
    `Estimasi: ${rupiah(h.total)}`;
  window.open(`https://wa.me/${nomorWA}?text=${encodeURIComponent(pesan)}`, "_blank");
}

form.addEventListener("input", hitung);
form.addEventListener("change", (e) => {
  // ganti layanan, jumlah balik ke awal
  if (e.target.name === "layanan") {
    document.getElementById("jumlah").value = layananDipilih().satuan === "pcs" ? 1 : 4;
  }
  hitung();
});
hitung();

// label baju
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
