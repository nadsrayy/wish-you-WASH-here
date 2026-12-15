// dashboard.js

let sesi = null; // diisi saat halaman dibuka (lihat paling bawah)

let halamanAktif = "ringkasan";
let filterAktif = "Semua";
let filterPesanan = "Menunggu";
let pesananDiproses = null; // kode PSN yang sedang dibuat jadi order

// ---------- umum ----------
function bukaHalaman(nama) {
  halamanAktif = nama;
  document.querySelectorAll(".halaman").forEach((h) => (h.hidden = h.id !== "hal-" + nama));
  document.querySelectorAll(".menu button[data-hal]").forEach((b) => b.classList.toggle("aktif", b.dataset.hal === nama));
  window.scrollTo({ top: 0 });
  muatHalaman();
}

function muatHalaman() {
  hitungBadge();
  if (halamanAktif === "pesanan") tampilPesanan();
  if (halamanAktif === "ringkasan") tampilRingkasan();
  if (halamanAktif === "order") tampilDaftar();
  if (halamanAktif === "rekap") tampilRekap();
  if (halamanAktif === "baru") hitungOrder();
}

function toast(pesan) {
  const t = document.getElementById("toast");
  t.textContent = pesan;
  t.classList.add("tampil");
  clearTimeout(t.timer);
  t.timer = setTimeout(() => t.classList.remove("tampil"), 2500);
}

function kelasStatus(status) {
  return "st-" + status.toLowerCase().replace(" ", "-");
}

function totalItem(order) {
  return order.items.reduce((jml, i) => jml + i.qty, 0);
}

// link nota + 4 digit wa, biar pelanggan langsung bisa buka
function linkNota(o) {
  return new URL("nota.html", location.href).href + `?kode=${o.kode}&t=${empatDigit(o.wa)}`;
}

async function keluar() {
  await db.keluar();
  location.href = "login.html";
}

async function resetData() {
  if (!confirm("Kembalikan semua data ke data contoh? Order yang kamu buat akan hilang.")) return;
  await db.resetDemo();
  toast("Data demo direset");
  muatHalaman();
}

function kartuStamp(terisi) {
  let isi = "";
  for (let i = 0; i < STAMP_PER_VOUCHER; i++) isi += `<i class="${i < terisi ? "isi" : ""}"></i>`;
  return `<span class="stamp-mini">${isi}</span>`;
}

// ---------- baris order (dipakai di ringkasan & daftar) ----------
function barisOrder(o) {
  const l = LAYANAN[o.layanan];
  const posisi = STATUS.indexOf(o.status);
  let tombolUtama = "";

  if (posisi < STATUS.indexOf("Siap Diambil")) {
    tombolUtama = `<button class="btn btn-lime btn-kecil" onclick="majukan('${o.kode}')">${STATUS[posisi + 1]} <i class="fa-solid fa-arrow-right"></i></button>`;
  } else if (o.status === "Siap Diambil") {
    tombolUtama = `<button class="btn btn-pink btn-kecil" onclick="bukaSerahkan('${o.kode}')"><i class="fa-solid fa-hand-holding"></i> Serahkan</button>`;
  }

  return `
    <article class="order-row">
      <div>
        <p class="order-kode">${o.kode}</p>
        <p class="muted">${tanggalPendek(o.masuk)}, ${jamSaja(o.masuk)}</p>
      </div>
      <div>
        <p class="order-nama">${escapeHTML(o.nama)}</p>
        <p class="muted">${escapeHTML(o.wa)}</p>
      </div>
      <div class="order-layanan">
        <p>${l.nama} · ${angka(o.berat)} ${l.satuan}</p>
        <p class="muted">${totalItem(o)} item · ${rupiah(o.total)}</p>
      </div>
      <div class="order-badge">
        <span class="badge ${kelasStatus(o.status)}">${o.status}</span>
        ${
          o.bayar.lunas
            ? `<span class="badge lunas">Lunas · ${o.bayar.metode}</span>`
            : o.bayar.menunggu
              ? `<span class="badge cek-bayar">Cek bayar · ${o.bayar.menunggu.metode}</span>`
              : `<span class="badge belum-lunas">Belum lunas</span>`
        }
      </div>
      <div class="order-aksi">
        ${tombolUtama}
        <button class="btn btn-kecil" onclick="bukaDetail('${o.kode}')">Detail</button>
      </div>
    </article>
  `;
}

async function majukan(kode) {
  const o = await db.majukanStatus(kode);
  toast(`${kode} → ${o.status}`);
  muatHalaman();
}

// ---------- ringkasan ----------
async function tampilRingkasan() {
  const orders = await db.semuaOrder();
  const hariIni = kunciTanggal(new Date());

  document.getElementById("sapaan").textContent = `Halo, ${sesi.nama} · ${tanggalPanjang(new Date())}`;

  const dibayarHariIni = orders.filter((o) => o.bayar.lunas && kunciTanggal(o.bayar.waktu) === hariIni);
  const pemasukan = dibayarHariIni.reduce((jml, o) => jml + o.total, 0);

  document.getElementById("statPemasukan").textContent = rupiah(pemasukan);
  document.getElementById("statMasuk").textContent = orders.filter((o) => kunciTanggal(o.masuk) === hariIni).length;
  document.getElementById("statProses").textContent = orders.filter((o) => ["Diterima", "Dicuci", "Disetrika"].includes(o.status)).length;
  document.getElementById("statSiap").textContent = orders.filter((o) => o.status === "Siap Diambil").length;

  // per metode
  const perMetode = METODE.map((m) => ({
    metode: m,
    jumlah: dibayarHariIni.filter((o) => o.bayar.metode === m).reduce((jml, o) => jml + o.total, 0),
  }));
  const kelas = { QRIS: "m-qris", Tunai: "m-tunai", Transfer: "m-transfer" };

  document.getElementById("barMetode").innerHTML = pemasukan
    ? perMetode.map((m) => `<span class="${kelas[m.metode]}" style="width:${(m.jumlah / pemasukan) * 100}%"></span>`).join("")
    : "";
  document.getElementById("legendMetode").innerHTML = perMetode
    .map((m) => `<li><i class="${kelas[m.metode]}"></i>${m.metode}<b>${rupiah(m.jumlah)}</b></li>`)
    .join("");

  const belumLunas = orders.filter((o) => !o.bayar.lunas).reduce((jml, o) => jml + o.total, 0);
  document.getElementById("belumLunas").textContent = rupiah(belumLunas);

  // yang perlu ditindak: siap diambil dulu, lalu belum lunas
  const perlu = orders.filter((o) => o.status === "Siap Diambil" || (!o.bayar.lunas && o.status !== "Selesai"));
  perlu.sort((a, b) => (a.status === "Siap Diambil" ? -1 : 1) - (b.status === "Siap Diambil" ? -1 : 1));

  // laporan bayar dari pelanggan didahulukan
  perlu.sort((a, b) => (b.bayar.menunggu ? 1 : 0) - (a.bayar.menunggu ? 1 : 0));

  const pesananBaru = (await db.semuaPesanan()).filter((p) => p.status === "Menunggu");

  document.getElementById("perluTindakan").innerHTML =
    pesananBaru.length || perlu.length
      ? pesananBaru.map(barisPesanan).join("") + perlu.map(barisOrder).join("")
      : `<p class="kosong">Semua beres! Tidak ada yang perlu ditindak.</p>`;
}

// ---------- daftar order ----------
function buatFilter() {
  const pilihan = ["Semua", ...STATUS, "Belum Lunas"];
  document.getElementById("filterStatus").innerHTML = pilihan
    .map((p) => `<button class="${p === filterAktif ? "aktif" : ""}" onclick="pilihFilter('${p}')">${p}</button>`)
    .join("");
}

function pilihFilter(nama) {
  filterAktif = nama;
  tampilDaftar();
}

async function tampilDaftar() {
  buatFilter();
  const kata = document.getElementById("cariOrder").value.trim().toLowerCase();
  let orders = await db.semuaOrder();

  if (filterAktif === "Belum Lunas") orders = orders.filter((o) => !o.bayar.lunas);
  else if (filterAktif !== "Semua") orders = orders.filter((o) => o.status === filterAktif);

  if (kata) {
    orders = orders.filter((o) => [o.kode, o.nama, o.wa].some((v) => v.toLowerCase().includes(kata)));
  }

  document.getElementById("daftarOrder").innerHTML = orders.length
    ? orders.map(barisOrder).join("")
    : `<p class="kosong">Tidak ada order yang cocok.</p>`;
}

// ---------- modal ----------
const modal = document.getElementById("modal");

function bukaModal(judul, isi) {
  document.getElementById("modalJudul").textContent = judul;
  document.getElementById("modalIsi").innerHTML = isi;
  if (!modal.open) modal.showModal();
}

function tutupModal() {
  modal.close();
}

// klik di luar kotak = tutup
modal.addEventListener("click", (e) => {
  if (e.target === modal) tutupModal();
});

async function bukaDetail(kode) {
  const o = await db.cariOrder(kode);
  const stamp = await db.stampPelanggan(o.wa);
  const l = LAYANAN[o.layanan];

  const items = o.items.map((i) => `<li><span>${escapeHTML(i.jenis)}</span><b>${i.qty}</b></li>`).join("");
  const riwayat = o.riwayat.map((r) => `<li><span>${r.status}</span><span>${tanggalPendek(r.waktu)}, ${jamSaja(r.waktu)}</span></li>`).join("");

  let tombol = `<button class="btn btn-lime" onclick="kirimNota('${o.kode}')"><i class="fa-brands fa-whatsapp"></i> Kirim Nota</button>`;
  if (o.status === "Siap Diambil") {
    tombol += `<button class="btn btn-pink" onclick="kirimPengingat('${o.kode}')"><i class="fa-solid fa-bell"></i> Kirim Pengingat</button>`;
    tombol += `<button class="btn btn-maroon" onclick="bukaSerahkan('${o.kode}')"><i class="fa-solid fa-hand-holding"></i> Serahkan</button>`;
  }
  if (!o.bayar.lunas) {
    tombol += `<button class="btn" onclick="bukaBayar('${o.kode}')"><i class="fa-solid fa-wallet"></i> Terima Bayar</button>`;
  }
  tombol += `<a class="btn" href="${linkNota(o)}" target="_blank"><i class="fa-solid fa-receipt"></i> Lihat Nota</a>`;

  const infoBayar = o.bayar.menunggu
    ? `<p class="info-bayar"><i class="fa-solid fa-circle-info"></i> Pelanggan lapor sudah bayar via ${o.bayar.menunggu.metode} (${jamSaja(o.bayar.menunggu.waktu)}). Cek mutasi, lalu konfirmasi.</p>`
    : "";

  bukaModal(
    o.kode,
    `
    ${infoBayar}
    <ul class="info-list">
      <li><span>Pelanggan</span><b>${escapeHTML(o.nama)} · ${escapeHTML(o.wa)}</b></li>
      <li><span>Layanan</span><b>${l.nama} · ${angka(o.berat)} ${l.satuan}</b></li>
      <li><span>Tambahan</span><b>${[o.parfum ? "Parfum" : "", o.antar ? "Antar-jemput" : ""].filter(Boolean).join(", ") || "-"}</b></li>
      ${o.pakaiVoucher ? `<li><span>Voucher stamp</span><b class="gratis">−${rupiah(o.potongan)}</b></li>` : ""}
      <li><span>Total</span><b>${rupiah(o.total)}</b></li>
      <li><span>Stamp pelanggan</span><b>${kartuStamp(stamp.terisi)} ${stamp.voucher > 0 ? stamp.voucher + " voucher" : stamp.terisi + "/" + STAMP_PER_VOUCHER}</b></li>
      <li><span>Status</span><span class="badge ${kelasStatus(o.status)}">${o.status}</span></li>
      <li><span>Pembayaran</span><b>${o.bayar.lunas ? `Lunas · ${o.bayar.metode}${o.bayar.referensi ? " (" + escapeHTML(o.bayar.referensi) + ")" : ""}` : "Belum lunas"}</b></li>
      <li><span>Pengingat terkirim</span><b>${o.pengingat.length}x</b></li>
      ${o.diambil ? `<li><span>Diambil</span><b>${tanggalPendek(o.diambil.waktu)}, ${jamSaja(o.diambil.waktu)} · ${o.diambil.cocok ? "jumlah cocok ✓" : "ada selisih"}</b></li>` : ""}
    </ul>

    <p class="blok-judul" style="margin-top: 18px">Rincian pakaian (${totalItem(o)} item)</p>
    <ul class="info-list">${items}</ul>

    <p class="blok-judul" style="margin-top: 18px">Riwayat</p>
    <ul class="info-list">${riwayat}</ul>

    <div class="modal-aksi">${tombol}</div>
  `
  );
}

// ---------- whatsapp ----------
function bukaWA(nomor, pesan) {
  window.open(`https://wa.me/${formatWA(nomor)}?text=${encodeURIComponent(pesan)}`, "_blank");
}

async function kirimNota(kode) {
  const o = await db.cariOrder(kode);
  const stamp = await db.stampPelanggan(o.wa);
  const l = LAYANAN[o.layanan];
  const rincian = o.items.map((i) => `- ${i.jenis}: ${i.qty}`).join("\n");

  const pesan =
    `Halo ${o.nama}, terima kasih sudah laundry di ${NAMA_TOKO} 🫧\n\n` +
    `Nota: ${o.kode}\n` +
    `Layanan: ${l.nama} · ${angka(o.berat)} ${l.satuan}\n` +
    `Rincian (${totalItem(o)} item):\n${rincian}\n\n` +
    `Total: ${rupiah(o.total)}\n` +
    `Pembayaran: ${o.bayar.lunas ? "Lunas (" + o.bayar.metode + ")" : "Bayar saat ambil"}\n` +
    `Stamp card: ${stamp.voucher > 0 ? "kamu punya " + stamp.voucher + " voucher cuci gratis 🎁" : stamp.terisi + "/" + STAMP_PER_VOUCHER + " stamp"}\n\n` +
    `Cek status & bayar online di sini:\n${linkNota(o)}`;

  bukaWA(o.wa, pesan);
}

async function kirimPengingat(kode) {
  const o = await db.cariOrder(kode);

  const pesan =
    `Halo ${o.nama}, cucian kamu sudah siap diambil 🎉\n\n` +
    `Nota: ${o.kode} (${totalItem(o)} item)\n` +
    (o.bayar.lunas ? "" : `Sisa bayar: ${rupiah(o.total)}\n`) +
    `Jam buka: ${JAM_BUKA}\n\n` +
    `Jangan lupa bawa nomor notanya ya. Terima kasih!`;

  bukaWA(o.wa, pesan);
  await db.catatPengingat(kode);
  toast("Pengingat dicatat");
  bukaDetail(kode);
  muatHalaman();
}

// ---------- pembayaran ----------
function pilihanMetode(nama, awal = "QRIS") {
  return `
    <div class="pilihan">
      ${METODE.map((m) => `<label><input type="radio" name="${nama}" value="${m}" ${m === awal ? "checked" : ""} /><span>${m}</span></label>`).join("")}
    </div>
    <div class="field" style="margin-top: 12px">
      <label for="${nama}Ref">No. referensi (opsional)</label>
      <input id="${nama}Ref" class="input" placeholder="Contoh: QR-12345 / TRF-BCA-0912" />
    </div>
  `;
}

async function bukaBayar(kode) {
  const o = await db.cariOrder(kode);
  bukaModal(
    "Terima Pembayaran",
    `
    <p>${o.kode} · ${escapeHTML(o.nama)}</p>
    <p class="total-besar">${rupiah(o.total)}</p>
    <p class="blok-judul" style="margin-top: 14px">Metode</p>
    ${pilihanMetode("metodeBayar", o.bayar.menunggu?.metode)}
    <div class="modal-aksi">
      <button class="btn btn-maroon" onclick="simpanBayar('${o.kode}')"><i class="fa-solid fa-check"></i> Tandai Lunas</button>
      <button class="btn" onclick="bukaDetail('${o.kode}')">Kembali</button>
    </div>
  `
  );
}

async function simpanBayar(kode) {
  const metode = document.querySelector('input[name="metodeBayar"]:checked').value;
  const ref = document.getElementById("metodeBayarRef").value.trim();
  await db.bayar(kode, metode, ref);
  toast(`${kode} lunas via ${metode}`);
  bukaDetail(kode);
  muatHalaman();
}

// ---------- serah terima + cek jumlah ----------
async function bukaSerahkan(kode) {
  const o = await db.cariOrder(kode);

  const baris = o.items
    .map(
      (item, i) => `
      <li>
        <span>${escapeHTML(item.jenis)} <small class="muted">(nota: ${item.qty})</small></span>
        <input type="number" min="0" data-harus="${item.qty}" id="cek${i}" oninput="cekJumlah()" aria-label="Jumlah ${escapeHTML(item.jenis)}" />
        <span class="hasil-cek" id="hasilCek${i}"></span>
      </li>`
    )
    .join("");

  bukaModal(
    "Serahkan Cucian",
    `
    <p>${o.kode} · ${escapeHTML(o.nama)}. Hitung ulang pakaian di depan pelanggan, lalu isi jumlahnya.</p>
    <ul class="cek-item" style="margin-top: 12px">${baris}</ul>
    <button type="button" class="btn btn-kecil" style="margin-top: 10px" onclick="isiSemuaCocok()">Semua sesuai nota</button>

    <div id="selisihBox" hidden>
      <p class="peringatan">Jumlah tidak sama dengan nota. Cek lagi atau tulis catatan.</p>
      <div class="field" style="margin-top: 10px">
        <label for="catatanSelisih">Catatan</label>
        <textarea id="catatanSelisih" class="input" rows="2" placeholder="Contoh: 1 kaos kaki tertinggal, diantar besok"></textarea>
      </div>
    </div>

    ${
      o.bayar.lunas
        ? `<p class="muted" style="margin-top: 14px">Pembayaran: lunas (${o.bayar.metode})</p>`
        : `<p class="blok-judul" style="margin-top: 18px">Pembayaran ${rupiah(o.total)}</p>${pilihanMetode("metodeSerah", o.bayar.menunggu?.metode || "Tunai")}`
    }

    <div class="modal-aksi">
      <button class="btn btn-maroon" id="tombolSerah" onclick="simpanSerahkan('${o.kode}')" disabled><i class="fa-solid fa-check"></i> Selesai & Serahkan</button>
      <button class="btn" onclick="bukaDetail('${o.kode}')">Kembali</button>
    </div>
  `
  );
}

function isiSemuaCocok() {
  document.querySelectorAll(".cek-item input").forEach((input) => (input.value = input.dataset.harus));
  cekJumlah();
}

// bandingkan jumlah yang dihitung dengan nota
function cekJumlah() {
  const inputs = [...document.querySelectorAll(".cek-item input")];
  let semuaTerisi = true;
  let adaSelisih = false;

  inputs.forEach((input, i) => {
    const hasil = document.getElementById("hasilCek" + i);
    if (input.value === "") {
      semuaTerisi = false;
      hasil.textContent = "";
      return;
    }
    const cocok = Number(input.value) === Number(input.dataset.harus);
    if (!cocok) adaSelisih = true;
    hasil.textContent = cocok ? "✓ cocok" : "✗ beda";
    hasil.className = "hasil-cek " + (cocok ? "ok" : "beda");
  });

  document.getElementById("selisihBox").hidden = !adaSelisih;

  const catatan = document.getElementById("catatanSelisih").value.trim();
  document.getElementById("tombolSerah").disabled = !semuaTerisi || (adaSelisih && !catatan);
}

document.addEventListener("input", (e) => {
  if (e.target.id === "catatanSelisih") cekJumlah();
});

async function simpanSerahkan(kode) {
  const o = await db.cariOrder(kode);
  const adaSelisih = !document.getElementById("selisihBox").hidden;
  const catatan = document.getElementById("catatanSelisih").value.trim();

  if (!o.bayar.lunas) {
    const metode = document.querySelector('input[name="metodeSerah"]:checked').value;
    await db.bayar(kode, metode, document.getElementById("metodeSerahRef").value.trim());
  }

  const sebelum = await db.stampPelanggan(o.wa);
  await db.serahkan(kode, !adaSelisih, catatan);
  const sesudah = await db.stampPelanggan(o.wa);

  if (sesudah.voucher > sebelum.voucher) {
    toast(`🎉 ${o.nama} dapat voucher cuci kering gratis!`);
  } else {
    toast(`${kode} selesai · stamp ${sesudah.terisi}/${STAMP_PER_VOUCHER}`);
  }
  bukaDetail(kode);
  muatHalaman();
}

// ---------- order baru ----------
let itemBaru = [];

function siapkanFormOrder() {
  document.getElementById("oLayanan").innerHTML = Object.entries(LAYANAN)
    .map(
      ([kode, l]) =>
        `<label><input type="radio" name="layanan" value="${kode}" ${kode === "setrika" ? "checked" : ""} /><span>${l.nama}</span></label>`
    )
    .join("");

  document.getElementById("presetPakaian").innerHTML = JENIS_PAKAIAN.map(
    (j) => `<button type="button" onclick="tambahItem('${j}')">+ ${j}</button>`
  ).join("");

  const form = document.getElementById("formOrder");
  form.addEventListener("input", hitungOrder);
  document.getElementById("oWa").addEventListener("input", cekStampBaru);
  form.addEventListener("change", (e) => {
    if (e.target.name === "layanan") {
      document.getElementById("oBerat").value = LAYANAN[e.target.value].satuan === "pcs" ? 1 : 3;
    }
    hitungOrder();
  });
}

function layananBaru() {
  return document.querySelector('#oLayanan input:checked').value;
}

function ubahBerat(arah) {
  const input = document.getElementById("oBerat");
  const step = LAYANAN[layananBaru()].satuan === "kg" ? 0.5 : 1;
  input.value = Math.min(100, Math.max(step, Number(input.value) + arah * step));
  hitungOrder();
}

function tambahItem(jenis) {
  const ada = itemBaru.find((i) => i.jenis === jenis);
  if (ada) ada.qty++;
  else itemBaru.push({ jenis, qty: 1 });
  tampilItem();
}

function ubahItem(index, arah) {
  itemBaru[index].qty += arah;
  if (itemBaru[index].qty < 1) itemBaru.splice(index, 1);
  tampilItem();
}

function hapusItem(index) {
  itemBaru.splice(index, 1);
  tampilItem();
}

function tampilItem() {
  document.getElementById("daftarItem").innerHTML = itemBaru.length
    ? itemBaru
        .map(
          (item, i) => `
        <li>
          <span><b>${item.jenis}</b></span>
          <span style="display:flex;gap:8px;align-items:center">
            <span class="stepper">
              <button type="button" onclick="ubahItem(${i}, -1)" aria-label="Kurangi">−</button>
              <input type="number" value="${item.qty}" min="1" onchange="itemBaru[${i}].qty = Math.max(1, Number(this.value) || 1); tampilItem()" aria-label="Jumlah ${item.jenis}" />
              <button type="button" onclick="ubahItem(${i}, 1)" aria-label="Tambah">+</button>
            </span>
            <button type="button" class="hapus" onclick="hapusItem(${i})" aria-label="Hapus"><i class="fa-solid fa-trash"></i></button>
          </span>
        </li>`
        )
        .join("")
    : `<li class="kosong">Belum ada pakaian. Klik tombol di atas untuk menambah.</li>`;
  hitungOrder();
}

let stampBaru = null; // stamp pelanggan yang sedang diinput

async function cekStampBaru() {
  const wa = document.getElementById("oWa").value.replace(/\D/g, "");
  stampBaru = wa.length >= 10 ? await db.stampPelanggan(wa) : null;
  hitungOrder();
}

function hitungOrder() {
  const layanan = layananBaru();
  const l = LAYANAN[layanan];
  const berat = Math.max(0.5, Number(document.getElementById("oBerat").value) || 1);
  const parfum = document.getElementById("oParfum").checked;
  const antar = document.getElementById("oAntar").checked;

  // info stamp & voucher
  const boxStamp = document.getElementById("oStamp");
  const boxVoucher = document.getElementById("oVoucherBox");
  boxStamp.hidden = !stampBaru;
  if (stampBaru) {
    boxStamp.innerHTML = `${kartuStamp(stampBaru.terisi)} <span>${stampBaru.voucher > 0 ? `<b>Punya ${stampBaru.voucher} voucher!</b>` : `${stampBaru.terisi}/${STAMP_PER_VOUCHER} stamp`}</span>`;
  }
  boxVoucher.hidden = !(stampBaru && stampBaru.voucher > 0 && layanan === "kering");
  if (boxVoucher.hidden) document.getElementById("oVoucher").checked = false;
  const pakaiVoucher = document.getElementById("oVoucher").checked;

  const h = hitungHarga({ layanan, berat, parfum, antar, pakaiVoucher });

  document.getElementById("oSatuan").textContent = l.satuan;
  document.getElementById("oTotal").textContent = rupiah(h.total);
  document.getElementById("oJumlahItem").textContent = itemBaru.reduce((jml, i) => jml + i.qty, 0);

  let rincian = `<li><span>${l.nama} · ${angka(berat)} ${l.satuan}</span><span>${rupiah(h.subtotal)}</span></li>`;
  if (parfum) rincian += `<li><span>Parfum premium</span><span>${rupiah(h.biayaParfum)}</span></li>`;
  if (antar) rincian += `<li><span>Antar-jemput</span><span class="${h.ongkir ? "" : "gratis"}">${h.ongkir ? rupiah(h.ongkir) : "Gratis"}</span></li>`;
  if (h.potongan) rincian += `<li><span>Voucher stamp</span><span class="gratis">−${rupiah(h.potongan)}</span></li>`;
  document.getElementById("oRincian").innerHTML = rincian;

  const bayar = document.querySelector('input[name="bayar"]:checked').value;
  document.getElementById("oRefBox").hidden = bayar === "nanti" || bayar === "Tunai";
}

async function simpanOrder(e) {
  e.preventDefault();

  if (itemBaru.length === 0) {
    toast("Tambahkan rincian pakaian dulu");
    return;
  }

  const bayar = document.querySelector('input[name="bayar"]:checked').value;
  const sekarang = new Date().toISOString();

  const order = await db.tambahOrder({
    nama: document.getElementById("oNama").value.trim(),
    wa: document.getElementById("oWa").value.trim(),
    layanan: layananBaru(),
    berat: Number(document.getElementById("oBerat").value),
    parfum: document.getElementById("oParfum").checked,
    antar: document.getElementById("oAntar").checked,
    pakaiVoucher: document.getElementById("oVoucher").checked,
    items: itemBaru.map((i) => ({ ...i })),
    bayar:
      bayar === "nanti"
        ? { lunas: false, metode: null, referensi: "", waktu: null }
        : { lunas: true, metode: bayar, referensi: document.getElementById("oRef").value.trim(), waktu: sekarang },
  });

  if (pesananDiproses) {
    await db.ubahStatusPesanan(pesananDiproses, "Diproses", { notaKode: order.kode });
    batalProses();
  }

  // kosongkan form
  document.getElementById("formOrder").reset();
  itemBaru = [];
  stampBaru = null;
  tampilItem();

  bukaModal(
    "Order Tersimpan 🎉",
    `
    <p class="nota-kode" style="font-family: var(--font-title); font-size: 2.4rem">${order.kode}</p>
    <p>${escapeHTML(order.nama)} · ${rupiah(order.total)} · ${order.items.reduce((j, i) => j + i.qty, 0)} item</p>
    <div class="modal-aksi">
      <button class="btn btn-lime" onclick="kirimNota('${order.kode}')"><i class="fa-brands fa-whatsapp"></i> Kirim Nota ke WA</button>
      <a class="btn" href="${linkNota(order)}" target="_blank"><i class="fa-solid fa-receipt"></i> Lihat Nota</a>
      <button class="btn btn-maroon" onclick="tutupModal()">Order Baru Lagi</button>
    </div>
  `
  );
}

// ---------- pesanan masuk ----------
async function hitungBadge() {
  const jumlah = (await db.semuaPesanan()).filter((p) => p.status === "Menunggu").length;
  const badge = document.getElementById("badgePesanan");
  badge.textContent = jumlah;
  badge.hidden = jumlah === 0;
}

function barisPesanan(p) {
  const l = LAYANAN[p.layanan];
  let tombol = "";

  if (p.status === "Menunggu") {
    tombol = `
      <button class="btn btn-lime btn-kecil" onclick="terimaPesanan('${p.kode}')"><i class="fa-solid fa-check"></i> Terima</button>
      <button class="btn btn-kecil" onclick="bukaTolak('${p.kode}')">Tolak</button>`;
  } else if (p.status === "Diterima" && p.cara === "jemput") {
    tombol = `<button class="btn btn-pink btn-kecil" onclick="jemputPesanan('${p.kode}')"><i class="fa-solid fa-truck-fast"></i> Jemput</button>`;
  }
  if (p.status === "Diterima" || p.status === "Dijemput") {
    tombol += `<button class="btn btn-maroon btn-kecil" onclick="prosesPesanan('${p.kode}')"><i class="fa-solid fa-scale-balanced"></i> Proses</button>`;
  }
  if (p.status === "Diproses") {
    tombol = `<button class="btn btn-kecil" onclick="bukaHalaman('order'); document.getElementById('cariOrder').value='${p.notaKode}'; tampilDaftar()">Nota ${p.notaKode}</button>`;
  }

  return `
    <article class="order-row">
      <div>
        <p class="order-kode">${p.kode}</p>
        <p class="muted">${tanggalPendek(p.dibuat)}, ${jamSaja(p.dibuat)}</p>
      </div>
      <div>
        <p class="order-nama">${escapeHTML(p.nama)}</p>
        <p class="muted">${escapeHTML(p.wa)}</p>
      </div>
      <div class="order-layanan">
        <p>${l.nama} · ±${angka(p.perkiraanBerat)} ${l.satuan}</p>
        <p class="muted">${(p.items || []).reduce((j, i) => j + i.qty, 0)} item · ${p.cara === "jemput" ? "Jemput" : "Antar sendiri"} · ${tanggalPendek(p.tanggal + "T12:00:00")}, ${p.jam}</p>
      </div>
      <div class="order-badge">
        <span class="badge st-${p.status.toLowerCase()}">${p.status === "Menunggu" ? "Pesanan baru" : p.status}</span>
      </div>
      <div class="order-aksi">
        ${tombol}
        <button class="btn btn-kecil" onclick="detailPesanan('${p.kode}')">Detail</button>
      </div>
    </article>
  `;
}

async function tampilPesanan() {
  const pilihan = ["Menunggu", "Diterima", "Dijemput", "Diproses", "Ditolak", "Semua"];
  document.getElementById("filterPesanan").innerHTML = pilihan
    .map((p) => `<button class="${p === filterPesanan ? "aktif" : ""}" onclick="filterPesanan='${p}'; tampilPesanan()">${p === "Menunggu" ? "Baru" : p}</button>`)
    .join("");

  let list = await db.semuaPesanan();
  if (filterPesanan !== "Semua") list = list.filter((p) => p.status === filterPesanan);

  document.getElementById("daftarPesanan").innerHTML = list.length
    ? list.map(barisPesanan).join("")
    : `<p class="kosong">Belum ada pesanan di sini.</p>`;
}

async function detailPesanan(kode) {
  const p = await db.cariPesanan(kode);
  const l = LAYANAN[p.layanan];
  const h = hitungHarga({ layanan: p.layanan, berat: p.perkiraanBerat, parfum: p.parfum, antar: p.cara === "jemput" });

  bukaModal(
    p.kode,
    `
    <ul class="info-list">
      <li><span>Pelanggan</span><b>${escapeHTML(p.nama)} · ${escapeHTML(p.wa)}</b></li>
      <li><span>Layanan</span><b>${l.nama} · ±${angka(p.perkiraanBerat)} ${l.satuan}${p.parfum ? " + parfum" : ""}</b></li>
      <li><span>Cara</span><b>${p.cara === "jemput" ? "Dijemput" : "Antar sendiri ke outlet"}</b></li>
      <li><span>Jadwal</span><b>${tanggalPanjang(p.tanggal + "T12:00:00")}, ${p.jam}</b></li>
      ${p.cara === "jemput" ? `<li><span>Alamat</span><b>${escapeHTML(p.alamat)}</b></li>` : ""}
      ${p.catatan ? `<li><span>Catatan</span><b>${escapeHTML(p.catatan)}</b></li>` : ""}
      ${p.mintaVoucher ? `<li><span>Voucher</span><b>Minta pakai voucher stamp</b></li>` : ""}
      <li><span>Perkiraan biaya</span><b>${rupiah(h.total)}</b></li>
      <li><span>Status</span><b>${p.status}${p.alasanTolak ? " · " + escapeHTML(p.alasanTolak) : ""}</b></li>
    </ul>

    <p class="blok-judul" style="margin-top: 18px">Pakaian dari pelanggan (${(p.items || []).reduce((j, i) => j + i.qty, 0)} item)</p>
    <ul class="info-list">${(p.items || []).map((i) => `<li><span>${escapeHTML(i.jenis)}</span><b>${i.qty}</b></li>`).join("") || "<li><span>Tidak diisi</span></li>"}</ul>
    <div class="modal-aksi">
      <button class="btn btn-lime" onclick="chatPelanggan('${p.kode}')"><i class="fa-brands fa-whatsapp"></i> Chat Pelanggan</button>
    </div>
  `
  );
}

async function chatPelanggan(kode) {
  const p = await db.cariPesanan(kode);
  bukaWA(p.wa, `Halo ${p.nama}, ini dari ${NAMA_TOKO} soal pesanan ${p.kode}.`);
}

function linkLacak(p) {
  return new URL("nota.html", location.href).href + `?kode=${p.kode}&t=${empatDigit(p.wa)}`;
}

async function terimaPesanan(kode) {
  const p = await db.ubahStatusPesanan(kode, "Diterima");
  const jadwal = `${tanggalPanjang(p.tanggal + "T12:00:00")}, ${p.jam}`;

  bukaWA(
    p.wa,
    `Halo ${p.nama}, pesanan laundry ${p.kode} sudah kami terima 🫧\n\n` +
      (p.cara === "jemput" ? `Kurir akan menjemput ke alamatmu pada ${jadwal}.` : `Silakan antar cucian ke outlet pada ${jadwal}.`) +
      `\n\nLacak pesanan:\n${linkLacak(p)}`
  );
  toast(`${kode} diterima`);
  muatHalaman();
}

function bukaTolak(kode) {
  bukaModal(
    "Tolak " + kode,
    `
    <div class="field">
      <label for="alasanTolak">Alasan (dikirim ke pelanggan)</label>
      <textarea id="alasanTolak" class="input" rows="2" placeholder="Contoh: jadwal jemput penuh, bisa pilih jam lain?"></textarea>
    </div>
    <div class="modal-aksi">
      <button class="btn btn-maroon" onclick="tolakPesanan('${kode}')">Tolak Pesanan</button>
      <button class="btn" onclick="tutupModal()">Batal</button>
    </div>
  `
  );
}

async function tolakPesanan(kode) {
  const alasan = document.getElementById("alasanTolak").value.trim();
  const p = await db.ubahStatusPesanan(kode, "Ditolak", { alasanTolak: alasan });
  bukaWA(p.wa, `Halo ${p.nama}, mohon maaf pesanan ${p.kode} belum bisa kami terima.${alasan ? "\nAlasan: " + alasan : ""}\n\nSilakan pesan ulang atau balas chat ini ya.`);
  tutupModal();
  toast(`${kode} ditolak`);
  muatHalaman();
}

async function jemputPesanan(kode) {
  const p = await db.ubahStatusPesanan(kode, "Dijemput");
  bukaWA(p.wa, `Halo ${p.nama}, kurir kami sedang menuju alamatmu untuk menjemput cucian (${p.kode}). Mohon disiapkan ya 🙏`);
  toast(`${kode} sedang dijemput`);
  muatHalaman();
}

// buka form order baru, data pelanggan sudah terisi
async function prosesPesanan(kode) {
  const p = await db.cariPesanan(kode);
  pesananDiproses = kode;
  bukaHalaman("baru");

  document.getElementById("oNama").value = p.nama;
  document.getElementById("oWa").value = p.wa;
  document.querySelector(`#oLayanan input[value="${p.layanan}"]`).checked = true;
  document.getElementById("oBerat").value = p.perkiraanBerat;
  document.getElementById("oParfum").checked = p.parfum;
  document.getElementById("oAntar").checked = p.cara === "jemput";

  // rincian dari pelanggan, kasir tinggal cocokkan
  itemBaru = (p.items || []).map((i) => ({ ...i }));
  tampilItem();
  await cekStampBaru();
  if (p.mintaVoucher && !document.getElementById("oVoucherBox").hidden) {
    document.getElementById("oVoucher").checked = true;
    hitungOrder();
  }

  document.getElementById("infoProsesKode").textContent = kode;
  document.getElementById("infoProses").hidden = false;
  hitungOrder();
}

function batalProses() {
  pesananDiproses = null;
  document.getElementById("infoProses").hidden = true;
}

// ---------- rekap harian ----------
async function tampilRekap() {
  const input = document.getElementById("rekapTanggal");
  if (!input.value) input.value = kunciTanggal(new Date());
  const tanggal = input.value;

  document.getElementById("rekapTanggalTeks").textContent = tanggalPanjang(tanggal + "T12:00:00");

  const orders = await db.semuaOrder();
  const bayarHariItu = orders
    .filter((o) => o.bayar.lunas && kunciTanggal(o.bayar.waktu) === tanggal)
    .sort((a, b) => new Date(a.bayar.waktu) - new Date(b.bayar.waktu));

  const total = bayarHariItu.reduce((jml, o) => jml + o.total, 0);
  document.getElementById("rekapTotal").textContent = rupiah(total);

  const warna = { QRIS: "", Tunai: "stat-lime", Transfer: "stat-sky" };
  document.getElementById("rekapMetode").innerHTML = METODE.map((m) => {
    const list = bayarHariItu.filter((o) => o.bayar.metode === m);
    const jumlah = list.reduce((jml, o) => jml + o.total, 0);
    return `<div class="stat ${warna[m]}"><p>${m} · ${list.length} transaksi</p><strong>${rupiah(jumlah)}</strong></div>`;
  }).join("");

  document.getElementById("rekapTabel").innerHTML = bayarHariItu.length
    ? `
    <table class="tabel">
      <thead>
        <tr><th>Jam</th><th>Nota</th><th>Pelanggan</th><th>Metode</th><th>Referensi</th><th class="kanan">Nominal</th></tr>
      </thead>
      <tbody>
        ${bayarHariItu
          .map(
            (o) => `
          <tr>
            <td>${jamSaja(o.bayar.waktu)}</td>
            <td>${o.kode}</td>
            <td>${escapeHTML(o.nama)}</td>
            <td><span class="badge ${o.bayar.metode === "QRIS" ? "belum-lunas" : o.bayar.metode === "Tunai" ? "lunas" : "st-dicuci"}">${o.bayar.metode}</span></td>
            <td>${escapeHTML(o.bayar.referensi) || "-"}</td>
            <td class="kanan">${rupiah(o.total)}</td>
          </tr>`
          )
          .join("")}
      </tbody>
      <tfoot>
        <tr><td colspan="5">Total</td><td class="kanan">${rupiah(total)}</td></tr>
      </tfoot>
    </table>`
    : `<p class="kosong">Belum ada pembayaran di tanggal ini.</p>`;
}

// ---------- mulai ----------
// jalan cuma kalau sudah login
// ---------- mulai ----------
async function mulaiDashboard() {
  sesi = await db.sesi();
  if (!sesi) return (location.href = "login.html"); // belum login

  siapkanFormOrder();
  tampilItem();
  bukaHalaman("ringkasan");

  // ada pesanan baru / pelanggan lapor bayar -> langsung muncul
  let jeda;
  db.dengar((tabel, e) => {
    clearTimeout(jeda);
    jeda = setTimeout(() => {
      if (tabel === "pesanan" && e.eventType === "INSERT") toast(`Pesanan baru dari ${e.new.nama} 🧺`);
      muatHalaman();
    }, 400);
  });
}

mulaiDashboard();
