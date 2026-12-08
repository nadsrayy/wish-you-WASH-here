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
