// nota.js (halaman lacak pembeli)
// contoh link dari whatsapp: nota.html?kode=WYW-001&t=0001
// t = 4 digit akhir no. wa, biar orang lain ga bisa intip pesanan

const wadah = document.getElementById("isiNota");
const param = new URLSearchParams(location.search);
const kode = (param.get("kode") || "").toUpperCase();
const empat = param.get("t") || "";

const REKENING = "BCA 1234567890 a.n. Wish You WASH Here"; // ganti dengan rekening asli

let kodeNota = ""; // nota yang sedang dibuka

function formLacak(pesan = "") {
  wadah.innerHTML = `
    <div class="panel">
      <h1 class="judul" style="font-size: 2.2rem; color: var(--tomato)">Lacak Pesanan</h1>
      <p>Masukkan kode pesanan (PSN-…) atau nomor nota (WYW-…), lalu 4 digit terakhir nomor WhatsApp-mu.</p>
      ${pesan ? `<p class="pesan-error" style="margin-top: 12px">${pesan}</p>` : ""}
      <form class="lacak-form" onsubmit="cari(event)">
        <input id="inputKode" class="input kapital" placeholder="PSN-001 / WYW-001" value="${escapeHTML(kode)}" aria-label="Kode" required />
        <input id="inputEmpat" class="input" placeholder="4 digit WA" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" value="${escapeHTML(empat)}" aria-label="4 digit terakhir WhatsApp" required />
        <button class="btn btn-maroon">Lacak</button>
      </form>
      <p class="muted" style="margin-top: 12px">Contoh demo: <b>WYW-002</b> + <b>0002</b>, atau <b>PSN-001</b> + <b>0011</b></p>
    </div>
  `;
}

function cari(e) {
  e.preventDefault();
  const k = document.getElementById("inputKode").value.trim().toUpperCase();
  const t = document.getElementById("inputEmpat").value.trim();
  location.search = `?kode=${encodeURIComponent(k)}&t=${encodeURIComponent(t)}`;
}

async function mulai() {
  if (!kode || !empat) return formLacak();

  const hasil = await db.lacak(kode, empat);
  if (!hasil) return formLacak("Kode atau 4 digit WhatsApp tidak cocok.");

  if (hasil.jenis === "pesanan") tampilPesanan(hasil.data);
  else await tampilNota(hasil.data, hasil.dariPesanan);
}

// ---------- pesanan yang belum jadi nota ----------
function tampilPesanan(p) {
  const l = LAYANAN[p.layanan];
  const ditolak = p.status === "Ditolak";
  const langkah = p.cara === "jemput" ? STATUS_PESANAN : STATUS_PESANAN.filter((s) => s !== "Dijemput");
  const posisi = langkah.indexOf(p.status);

  const label = {
    Menunggu: "Menunggu konfirmasi",
    Diterima: "Dikonfirmasi laundry",
    Dijemput: "Kurir menuju lokasimu",
    Diproses: "Ditimbang & dibuat nota",
  };

  const timeline = ditolak
    ? `<li class="current"><b>Pesanan ditolak</b><small>${escapeHTML(p.alasanTolak) || "Hubungi laundry untuk info."}</small></li>`
    : langkah
        .map((s, i) => {
          const catat = p.riwayat.find((r) => r.status === s);
          let kelas = "belum";
          if (i < posisi) kelas = "done";
          if (i === posisi) kelas = "current";
          return `<li class="${kelas}"><b>${label[s]}</b><small>${catat ? `${tanggalPendek(catat.waktu)}, ${jamSaja(catat.waktu)}` : "Menunggu"}</small></li>`;
        })
        .join("");

  const h = hitungHarga({ layanan: p.layanan, berat: p.perkiraanBerat, parfum: p.parfum, antar: p.cara === "jemput", pakaiVoucher: p.mintaVoucher });
  const pesanWA = encodeURIComponent(`Halo ${NAMA_TOKO}, saya mau tanya soal pesanan ${p.kode}.`);

  wadah.innerHTML = `
    <article class="nota">
      <div class="nota-head">
        <p class="logo">Wish You <span>WASH</span> Here</p>
        <p class="nota-kode">${p.kode}</p>
        <p class="muted">Dipesan ${tanggalPanjang(p.dibuat)}, ${jamSaja(p.dibuat)}</p>
        <p class="nota-status"><span class="badge ${ditolak ? "belum-lunas" : "st-dicuci"}">${ditolak ? "Ditolak" : label[p.status]}</span></p>
      </div>

      <section class="nota-sec">
        <p>Halo <b>${escapeHTML(p.nama)}</b>! Pesananmu sudah kami terima. Setelah cucian ditimbang di outlet, halaman ini otomatis berubah jadi nota lengkap.</p>
      </section>

      <section class="nota-sec">
        <h3>Status pesanan</h3>
        <ol class="timeline-v">${timeline}</ol>
      </section>

      <section class="nota-sec">
        <h3>Pakaian yang kamu daftarkan · ${(p.items || []).reduce((j, i) => j + i.qty, 0)} item</h3>
        <ul class="info-list">${(p.items || []).map((i) => `<li><span>${escapeHTML(i.jenis)}</span><b>${i.qty}</b></li>`).join("")}</ul>
        <p class="muted" style="margin-top: 8px">Akan dihitung ulang bersama kurir/kasir.</p>
      </section>

      <section class="nota-sec">
        <h3>Detail</h3>
        <ul class="info-list">
          <li><span>Layanan</span><b>${l.nama}</b></li>
          <li><span>Perkiraan</span><b>${angka(p.perkiraanBerat)} ${l.satuan}${p.parfum ? " + parfum" : ""}</b></li>
          <li><span>${p.cara === "jemput" ? "Dijemput" : "Antar ke outlet"}</span><b>${tanggalPendek(p.tanggal + "T12:00:00")}, ${p.jam}</b></li>
          ${p.cara === "jemput" ? `<li><span>Alamat</span><b>${escapeHTML(p.alamat)}</b></li>` : ""}
          ${p.catatan ? `<li><span>Catatan</span><b>${escapeHTML(p.catatan)}</b></li>` : ""}
          ${p.mintaVoucher ? `<li><span>Voucher</span><b>Minta pakai voucher stamp</b></li>` : ""}
        </ul>
        <p class="nota-total" style="margin-top: 10px"><span>Perkiraan</span><span>${rupiah(h.total)}</span></p>
        <p class="muted">Harga final mengikuti hasil timbang di outlet.</p>
      </section>
    </article>

    <div class="modal-aksi" style="justify-content: center">
      <a class="btn btn-lime" href="https://wa.me/${WA_TOKO}?text=${pesanWA}" target="_blank"><i class="fa-brands fa-whatsapp"></i> Tanya Laundry</a>
      <button class="btn" onclick="formLacak()"><i class="fa-solid fa-magnifying-glass"></i> Lacak yang lain</button>
    </div>
  `;
}

// ---------- nota lengkap ----------
async function tampilNota(o, dariPesanan) {
  const stamp = await db.stampPelanggan(o.wa);
  const l = LAYANAN[o.layanan];
  const jumlahItem = o.items.reduce((jml, i) => jml + i.qty, 0);
  const posisi = STATUS.indexOf(o.status);

  const timeline = STATUS.map((s, i) => {
    const catat = o.riwayat.find((r) => r.status === s);
    let kelas = "belum";
    if (i < posisi) kelas = "done";
    if (i === posisi) kelas = "current";
    const waktu = catat ? `${tanggalPendek(catat.waktu)}, ${jamSaja(catat.waktu)}` : "Menunggu";
    return `<li class="${kelas}"><b>${s}</b><small>${waktu}</small></li>`;
  }).join("");

  const items = o.items.map((i) => `<li><span>${escapeHTML(i.jenis)}</span><b>${i.qty}</b></li>`).join("");

  let rincianHarga = `<li><span>${l.nama} · ${angka(o.berat)} ${l.satuan}</span><b>${rupiah(o.subtotal)}</b></li>`;
  if (o.parfum) rincianHarga += `<li><span>Parfum premium</span><b>${rupiah(o.biayaParfum)}</b></li>`;
  if (o.antar) rincianHarga += `<li><span>Antar-jemput</span><b>${o.ongkir ? rupiah(o.ongkir) : "Gratis"}</b></li>`;
  if (o.pakaiVoucher) rincianHarga += `<li><span>Voucher stamp</span><b class="gratis">−${rupiah(o.potongan)}</b></li>`;

  // kartu stamp
  let lingkaran = "";
  for (let i = 0; i < STAMP_PER_VOUCHER; i++) {
    lingkaran += `<span class="${i < stamp.terisi ? "isi" : ""}">${i < stamp.terisi ? '<i class="fa-solid fa-shirt"></i>' : i + 1}</span>`;
  }
  const infoStamp =
    stamp.voucher > 0
      ? `<p class="stamp-voucher">🎁 Kamu punya <b>${stamp.voucher} voucher</b> cuci kering gratis (maks ${VOUCHER_MAKS_KG} kg). Centang "Pakai voucher" saat pesan berikutnya!</p>`
      : `<p class="muted">Kumpulkan ${STAMP_PER_VOUCHER - stamp.terisi} stamp lagi untuk voucher cuci kering gratis (maks ${VOUCHER_MAKS_KG} kg). Stamp didapat setiap cucian selesai diambil.</p>`;

  let infoAmbil = "";
  if (o.status === "Siap Diambil") {
    infoAmbil = `<p class="info-siap">Cucianmu sudah siap diambil! Jam buka ${JAM_BUKA}.</p>`;
  }
  if (o.diambil) {
    infoAmbil = `<p class="muted" style="margin-top: 8px">Diambil ${tanggalPendek(o.diambil.waktu)}, ${jamSaja(o.diambil.waktu)} · ${o.diambil.cocok ? "jumlah sudah dicek dan cocok ✓" : "catatan: " + escapeHTML(o.diambil.catatan)}</p>`;
  }

  // bagian bayar
  let bagianBayar;
  if (o.bayar.lunas) {
    bagianBayar = `<span class="badge lunas">Lunas · ${o.bayar.metode}</span>`;
  } else if (o.bayar.menunggu) {
    bagianBayar = `<p class="info-tunggu"><i class="fa-regular fa-clock"></i> Pembayaran ${o.bayar.menunggu.metode} sedang dicek kasir (${jamSaja(o.bayar.menunggu.waktu)}).</p>`;
  } else {
    bagianBayar = `
      <span class="badge belum-lunas">Belum dibayar</span>
      <button class="btn btn-lime btn-full" style="margin-top: 12px" onclick="bukaBayar()"><i class="fa-solid fa-qrcode"></i> Bayar Sekarang</button>
      <p class="muted" style="margin-top: 6px; text-align: center">Atau bayar tunai saat ambil.</p>
    `;
  }

  const pesanWA = encodeURIComponent(`Halo ${NAMA_TOKO}, saya mau tanya soal nota ${o.kode}.`);

  wadah.innerHTML = `
    <article class="nota">
      <div class="nota-head">
        <p class="logo">Wish You <span>WASH</span> Here</p>
        <p class="nota-kode">${o.kode}</p>
        <p class="muted">Masuk ${tanggalPanjang(o.masuk)}, ${jamSaja(o.masuk)}${dariPesanan ? ` · dari pesanan ${dariPesanan}` : ""}</p>
        <p class="nota-status"><span class="badge ${"st-" + o.status.toLowerCase().replace(" ", "-")}">${o.status}</span></p>
      </div>

      <section class="nota-sec">
        <p>Halo <b>${escapeHTML(o.nama)}</b>! Ini nota digital cucianmu.</p>
        ${infoAmbil}
      </section>

      <section class="nota-sec">
        <h3>Status cucian</h3>
        <ol class="timeline-v">${timeline}</ol>
      </section>

      <section class="nota-sec">
        <h3>Rincian pakaian · ${jumlahItem} item</h3>
        <ul class="info-list">${items}</ul>
        <p class="muted" style="margin-top: 8px">Jumlah ini akan dicek ulang bersama kamu saat pengambilan.</p>
      </section>

      <section class="nota-sec">
        <h3>Stamp card · ${stamp.terisi}/${STAMP_PER_VOUCHER}</h3>
        <div class="stamp-card">${lingkaran}</div>
        ${infoStamp}
      </section>

      <section class="nota-sec">
        <h3>Pembayaran</h3>
        <ul class="info-list">${rincianHarga}</ul>
        <p class="nota-total" style="margin-top: 10px"><span>Total</span><span>${rupiah(o.total)}</span></p>
        <div style="margin-top: 8px">${bagianBayar}</div>
      </section>
    </article>

    <div class="modal-aksi" style="justify-content: center">
      <a class="btn btn-lime" href="https://wa.me/${WA_TOKO}?text=${pesanWA}" target="_blank"><i class="fa-brands fa-whatsapp"></i> Tanya Laundry</a>
      <button class="btn" onclick="formLacak()"><i class="fa-solid fa-magnifying-glass"></i> Lacak yang lain</button>
    </div>
  `;

  kodeNota = o.kode;
  document.getElementById("bayarTotal").textContent = rupiah(o.total);
  document.getElementById("bayarKode").textContent = o.kode;
  document.getElementById("rekening").textContent = REKENING;
}

// ---------- bayar jarak jauh ----------
const modalBayar = document.getElementById("modalBayar");

function bukaBayar() {
  pilihMetode("QRIS");
  modalBayar.showModal();
}

function pilihMetode(metode) {
  document.querySelectorAll(".tab-bayar button").forEach((b) => b.classList.toggle("aktif", b.dataset.metode === metode));
  document.getElementById("bayarQris").hidden = metode !== "QRIS";
  document.getElementById("bayarTransfer").hidden = metode !== "Transfer";
  modalBayar.dataset.metode = metode;
}

async function sudahBayar() {
  await db.laporBayar(kodeNota, modalBayar.dataset.metode);
  modalBayar.close();
  mulai();
}

modalBayar.addEventListener("click", (e) => {
  if (e.target === modalBayar) modalBayar.close();
});

mulai();
