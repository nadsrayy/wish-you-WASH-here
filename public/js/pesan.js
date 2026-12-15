// pesan.js (pesan laundry tanpa akun)

const form = document.getElementById("formPesan");

// isi pilihan layanan & jam
document.getElementById("pilihLayanan").innerHTML = Object.entries(LAYANAN)
  .map(([kode, l]) => `<label><input type="radio" name="layanan" value="${kode}" /><span>${l.nama}</span></label>`)
  .join("");

document.getElementById("jam").innerHTML = JAM_JEMPUT.map((j) => `<option>${j}</option>`).join("");

document.getElementById("presetPakaian").innerHTML = JENIS_PAKAIAN.map(
  (j) => `<button type="button" onclick="tambahItem('${j}')">+ ${j}</button>`
).join("");

// daftar pakaian yang mau dicuci
let items = [];

function tambahItem(jenis) {
  const ada = items.find((i) => i.jenis === jenis);
  if (ada) ada.qty++;
  else items.push({ jenis, qty: 1 });
  tampilItem();
}

function ubahItem(index, arah) {
  items[index].qty += arah;
  if (items[index].qty < 1) items.splice(index, 1);
  tampilItem();
}

function tampilItem() {
  document.getElementById("daftarItem").innerHTML = items.length
    ? items
        .map(
          (item, i) => `
        <li>
          <b>${item.jenis}</b>
          <span class="stepper">
            <button type="button" onclick="ubahItem(${i}, -1)" aria-label="Kurangi">−</button>
            <input type="number" value="${item.qty}" min="1" onchange="items[${i}].qty = Math.max(1, Number(this.value) || 1); tampilItem()" aria-label="Jumlah ${item.jenis}" />
            <button type="button" onclick="ubahItem(${i}, 1)" aria-label="Tambah">+</button>
          </span>
        </li>`
        )
        .join("")
    : `<li class="kosong">Belum ada. Klik jenis pakaian di atas.</li>`;

  document.getElementById("jumlahItem").textContent = items.reduce((jml, i) => jml + i.qty, 0);
  if (items.length) document.getElementById("errorItem").hidden = true;
}

// tanggal paling cepat hari ini
document.getElementById("tanggal").min = kunciTanggal(new Date());
document.getElementById("tanggal").value = kunciTanggal(new Date());

// data dari kalkulator di beranda (kalau ada)
const param = new URLSearchParams(location.search);
const layananAwal = LAYANAN[param.get("layanan")] ? param.get("layanan") : "setrika";
form.querySelector(`input[name="layanan"][value="${layananAwal}"]`).checked = true;
if (param.get("berat")) document.getElementById("berat").value = param.get("berat");
if (param.get("parfum") === "1") document.getElementById("parfum").checked = true;
if (param.get("cara") === "antar") form.querySelector('input[name="cara"][value="antar"]').checked = true;

function layananDipilih() {
  return form.querySelector('input[name="layanan"]:checked').value;
}

function caraDipilih() {
  return form.querySelector('input[name="cara"]:checked').value;
}

function ubahBerat(arah) {
  const input = document.getElementById("berat");
  const step = LAYANAN[layananDipilih()].satuan === "kg" ? 0.5 : 1;
  input.value = Math.min(50, Math.max(1, Number(input.value) + arah * step));
  hitung();
}

function hitung() {
  const layanan = layananDipilih();
  const l = LAYANAN[layanan];
  const input = document.getElementById("berat");
  if (l.satuan === "pcs") input.value = Math.max(1, Math.round(input.value));
  const berat = Math.max(1, Number(input.value) || 1);

  const jemput = caraDipilih() === "jemput";
  const parfum = document.getElementById("parfum").checked;

  // voucher cuma muncul kalau pilih cuci kering
  document.getElementById("voucherBox").hidden = layanan !== "kering";
  const pakaiVoucher = layanan === "kering" && document.getElementById("pakaiVoucher").checked;

  const h = hitungHarga({ layanan, berat, parfum, antar: jemput, pakaiVoucher });

  document.getElementById("satuan").textContent = l.satuan;
  document.getElementById("total").textContent = rupiah(h.total);

  let rincian = `<li><span>${l.nama} · ${angka(berat)} ${l.satuan}</span><span>${rupiah(h.subtotal)}</span></li>`;
  if (parfum) rincian += `<li><span>Parfum premium</span><span>${rupiah(h.biayaParfum)}</span></li>`;
  if (jemput) rincian += `<li><span>Antar-jemput</span><span class="${h.ongkir ? "" : "gratis"}">${h.ongkir ? rupiah(h.ongkir) : "Gratis"}</span></li>`;
  if (h.potongan) rincian += `<li><span>Voucher stamp*</span><span class="gratis">−${rupiah(h.potongan)}</span></li>`;
  document.getElementById("rincian").innerHTML = rincian;

  // alamat cuma perlu kalau dijemput
  document.getElementById("alamatBox").hidden = !jemput;
  document.getElementById("alamat").required = jemput;
  document.getElementById("judulJadwal").textContent = jemput ? "6. Jadwal jemput" : "6. Rencana datang ke outlet";
}

form.addEventListener("input", hitung);
form.addEventListener("change", (e) => {
  if (e.target.name === "layanan") {
    document.getElementById("berat").value = LAYANAN[e.target.value].satuan === "pcs" ? 1 : 4;
  }
  hitung();
});
hitung();
tampilItem();

async function kirimPesanan(e) {
  e.preventDefault();

  if (items.length === 0) {
    document.getElementById("errorItem").hidden = false;
    document.getElementById("presetPakaian").scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }

  const jemput = caraDipilih() === "jemput";
  const wa = document.getElementById("wa").value.trim();

  const tombol = e.submitter;
  if (tombol) tombol.disabled = true;

  let pesanan;
  try {
    pesanan = await db.tambahPesanan({
      nama: document.getElementById("nama").value.trim(),
      wa,
      layanan: layananDipilih(),
      perkiraanBerat: Number(document.getElementById("berat").value),
      parfum: document.getElementById("parfum").checked,
      cara: jemput ? "jemput" : "antar",
      alamat: jemput ? document.getElementById("alamat").value.trim() : "",
      tanggal: document.getElementById("tanggal").value,
      jam: document.getElementById("jam").value,
      catatan: document.getElementById("catatan").value.trim(),
      items: items.map((i) => ({ ...i })),
      mintaVoucher: layananDipilih() === "kering" && document.getElementById("pakaiVoucher").checked,
    });
  } catch (err) {
    if (tombol) tombol.disabled = false;
    const salah = document.getElementById("errorKirim");
    salah.textContent = "Pesanan gagal dikirim: " + err.message;
    salah.hidden = false;
    return;
  }

  const linkLacak = `nota.html?kode=${pesanan.kode}&t=${empatDigit(wa)}`;
  const pesanWA = encodeURIComponent(`Halo ${NAMA_TOKO}, saya baru pesan lewat web dengan kode ${pesanan.kode}.`);

  document.getElementById("halamanPesan").innerHTML = `
    <div class="panel sukses">
      <p class="muted">Pesanan terkirim 🎉</p>
      <p class="nota-kode">${pesanan.kode}</p>
      <p>Simpan kode ini. Kami akan konfirmasi lewat WhatsApp ke <b>${escapeHTML(wa)}</b>.</p>
      <ul class="info-list" style="margin-top: 16px; text-align: left">
        <li><span>Layanan</span><b>${LAYANAN[pesanan.layanan].nama}</b></li>
        <li><span>${jemput ? "Dijemput" : "Antar ke outlet"}</span><b>${tanggalPendek(pesanan.tanggal + "T12:00:00")}, ${pesanan.jam}</b></li>
        <li><span>Untuk lacak</span><b>kode + 4 digit akhir WA (${empatDigit(wa)})</b></li>
      </ul>
      <div class="modal-aksi" style="justify-content: center">
        <a class="btn btn-lime" href="${linkLacak}"><i class="fa-solid fa-location-dot"></i> Lacak Pesanan</a>
        <a class="btn" href="https://wa.me/${WA_TOKO}?text=${pesanWA}" target="_blank"><i class="fa-brands fa-whatsapp"></i> Chat Laundry</a>
      </div>
    </div>
  `;
  window.scrollTo({ top: 0 });
}
