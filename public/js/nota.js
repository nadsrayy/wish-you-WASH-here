// nota.js (halaman pembeli)
// dibuka dari link di whatsapp, contoh: nota.html?kode=WYW-001

const wadah = document.getElementById("isiNota");
const kode = new URLSearchParams(location.search).get("kode");

function formCari(pesan = "") {
  wadah.innerHTML = `
    <div class="panel">
      <h1 class="judul" style="font-size: 2.2rem; color: var(--tomato)">Cek Nota</h1>
      <p>Masukkan nomor nota yang dikirim ke WhatsApp-mu.</p>
      ${pesan ? `<p class="pesan-error" style="margin-top: 12px">${pesan}</p>` : ""}
      <form class="cari-nota" onsubmit="cariNota(event)">
        <input id="inputKode" class="input" placeholder="Contoh: WYW-001" aria-label="Nomor nota" required />
        <button class="btn btn-maroon">Cek</button>
      </form>
    </div>
  `;
}

function cariNota(e) {
  e.preventDefault();
  const kodeBaru = document.getElementById("inputKode").value.trim().toUpperCase();
  location.search = "?kode=" + encodeURIComponent(kodeBaru);
}

async function tampilNota() {
  if (!kode) return formCari();

  const o = await db.cariOrder(kode);
  if (!o) return formCari(`Nota "${escapeHTML(kode)}" tidak ditemukan.`);

  const l = LAYANAN[o.layanan];
  const jumlahItem = o.items.reduce((jml, i) => jml + i.qty, 0);
  const posisi = STATUS.indexOf(o.status);

  // timeline status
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

  // pesan sesuai status
  let infoAmbil = "";
  if (o.status === "Siap Diambil") {
    infoAmbil = `<p class="peringatan" style="background: var(--lime); color: var(--maroon)">Cucianmu sudah siap diambil! Jam buka ${JAM_BUKA}.</p>`;
  }
  if (o.diambil) {
    infoAmbil = `<p class="muted" style="margin-top: 8px">Diambil ${tanggalPendek(o.diambil.waktu)}, ${jamSaja(o.diambil.waktu)} · ${o.diambil.cocok ? "jumlah sudah dicek dan cocok ✓" : "ada catatan: " + escapeHTML(o.diambil.catatan)}</p>`;
  }

  const pesanWA = encodeURIComponent(`Halo ${NAMA_TOKO}, saya mau tanya soal nota ${o.kode}.`);

  wadah.innerHTML = `
    <article class="nota">
      <div class="nota-head">
        <p class="logo">Wish You <span>WASH</span> Here</p>
        <p class="nota-kode">${o.kode}</p>
        <p class="muted">Masuk ${tanggalPanjang(o.masuk)}, ${jamSaja(o.masuk)}</p>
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
        <h3>Pembayaran</h3>
        <ul class="info-list">${rincianHarga}</ul>
        <p class="nota-total" style="margin-top: 10px"><span>Total</span><span>${rupiah(o.total)}</span></p>
        <p style="margin-top: 8px">
          <span class="badge ${o.bayar.lunas ? "lunas" : "belum-lunas"}">${o.bayar.lunas ? "Lunas · " + o.bayar.metode : "Bayar saat ambil"}</span>
        </p>
      </section>
    </article>

    <div class="modal-aksi" style="justify-content: center">
      <a class="btn btn-lime" href="https://wa.me/${WA_TOKO}?text=${pesanWA}" target="_blank"><i class="fa-brands fa-whatsapp"></i> Tanya Laundry</a>
      <button class="btn" onclick="formCari()"><i class="fa-solid fa-magnifying-glass"></i> Cek nota lain</button>
    </div>
  `;
}

tampilNota();
