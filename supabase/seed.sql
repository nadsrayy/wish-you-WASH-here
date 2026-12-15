-- =========================================================
-- Wish You WASH Here · data contoh (demo)
-- jalankan SETELAH schema.sql, di SQL Editor > Run
-- tombol "Reset Data Demo" di dashboard memanggil fungsi ini juga
-- =========================================================

-- bantuan: riwayat status -> json
create or replace function demo_riwayat(st text[], wkt timestamptz[])
returns jsonb language sql immutable as $$
  select coalesce(jsonb_agg(jsonb_build_object('status', st[i], 'waktu', wkt[i]) order by i), '[]')
  from generate_subscripts(st, 1) i;
$$;

create or replace function reset_demo()
returns void language plpgsql security definer set search_path = public as $$
declare
  n timestamptz := now();
  -- pelanggan demo buat video 
  demo1_nama text := 'Nadila';
  demo1_wa text := '081246569369';
  demo2_nama text := 'Nimo';
  demo2_wa text := '0881024140388';
begin
  delete from pesanan where true;
  delete from orders where true;

  insert into orders (kode, nama, wa, layanan, berat, parfum, antar, items, masuk, status, riwayat, bayar, diambil) values
  ('WYW-001', 'Rina', '081234500001', 'setrika', 3.5, false, false,
    '[{"jenis":"Kaos","qty":6},{"jenis":"Celana panjang","qty":3},{"jenis":"Kemeja","qty":2},{"jenis":"Kaos kaki (psg)","qty":4}]',
    n - interval '2 days 3 hours', 'Siap Diambil',
    demo_riwayat(array['Diterima','Dicuci','Disetrika','Siap Diambil'], array[n - interval '2 days 3 hours', n - interval '2 days 1 hour', n - interval '1 day 5 hours', n - interval '4 hours']),
    jsonb_build_object('lunas', true, 'metode', 'QRIS', 'referensi', 'QR-77812', 'waktu', n - interval '2 hours'), null),

  ('WYW-002', 'Budi', '081234500002', 'kering', 5, true, true,
    '[{"jenis":"Kaos","qty":10},{"jenis":"Celana pendek","qty":4},{"jenis":"Handuk","qty":2},{"jenis":"Pakaian dalam","qty":6}]',
    n - interval '5 hours', 'Dicuci',
    demo_riwayat(array['Diterima','Dicuci'], array[n - interval '5 hours', n - interval '3 hours']),
    '{"lunas":false,"metode":null,"referensi":"","waktu":null}', null),

  ('WYW-003', 'Sari', '081234500003', 'bedcover', 2, false, false,
    '[{"jenis":"Lainnya","qty":2}]',
    n - interval '1 day 2 hours', 'Disetrika',
    demo_riwayat(array['Diterima','Dicuci','Disetrika'], array[n - interval '1 day 2 hours', n - interval '1 day 1 hour', n - interval '6 hours']),
    jsonb_build_object('lunas', true, 'metode', 'Tunai', 'referensi', '', 'waktu', n - interval '1 day 2 hours'), null),

  ('WYW-004', 'Dimas', '081234500004', 'express', 2.5, false, false,
    '[{"jenis":"Kemeja","qty":5},{"jenis":"Celana panjang","qty":2}]',
    n - interval '2 hours', 'Diterima',
    demo_riwayat(array['Diterima'], array[n - interval '2 hours']),
    jsonb_build_object('lunas', true, 'metode', 'Transfer', 'referensi', 'TRF-BCA-0912', 'waktu', n - interval '2 hours'), null),

  ('WYW-005', 'Ayu', '081234500005', 'setrika', 4, true, false,
    '[{"jenis":"Kaos","qty":8},{"jenis":"Rok","qty":3},{"jenis":"Jaket","qty":1}]',
    n - interval '3 days 1 hour', 'Selesai',
    demo_riwayat(array['Diterima','Dicuci','Disetrika','Siap Diambil','Selesai'], array[n - interval '3 days 1 hour', n - interval '3 days', n - interval '2 days 4 hours', n - interval '1 day 6 hours', n - interval '1 hour']),
    jsonb_build_object('lunas', true, 'metode', 'QRIS', 'referensi', 'QR-77790', 'waktu', n - interval '1 hour'),
    jsonb_build_object('waktu', n - interval '1 hour', 'cocok', true, 'catatan', '')),

  ('WYW-006', 'Fajar', '081234500006', 'kering', 6, false, true,
    '[{"jenis":"Kaos","qty":12},{"jenis":"Celana pendek","qty":5},{"jenis":"Handuk","qty":3}]',
    n - interval '2 days 6 hours', 'Siap Diambil',
    demo_riwayat(array['Diterima','Dicuci','Disetrika','Siap Diambil'], array[n - interval '2 days 6 hours', n - interval '2 days 4 hours', n - interval '1 day 3 hours', n - interval '1 day 1 hour']),
    '{"lunas":false,"metode":null,"referensi":"","waktu":null}', null),

  ('WYW-007', 'Lestari', '081234500007', 'setrika', 3, false, false,
    '[{"jenis":"Kemeja","qty":4},{"jenis":"Rok","qty":2},{"jenis":"Kaos","qty":3}]',
    n - interval '4 days 2 hours', 'Selesai',
    demo_riwayat(array['Diterima','Dicuci','Disetrika','Siap Diambil','Selesai'], array[n - interval '4 days 2 hours', n - interval '4 days', n - interval '3 days 3 hours', n - interval '2 days 5 hours', n - interval '1 day 4 hours']),
    jsonb_build_object('lunas', true, 'metode', 'Tunai', 'referensi', '', 'waktu', n - interval '1 day 4 hours'),
    jsonb_build_object('waktu', n - interval '1 day 4 hours', 'cocok', true, 'catatan', '')),

  -- pelanggan demo 1: cucian siap diambil, belum bayar, sudah 4 stamp
  ('WYW-012', demo1_nama, demo1_wa, 'setrika', 4, true, false,
    '[{"jenis":"Kemeja","qty":5},{"jenis":"Kaos","qty":6},{"jenis":"Celana panjang","qty":3},{"jenis":"Kaos kaki (psg)","qty":2}]',
    n - interval '2 days 1 hour', 'Siap Diambil',
    demo_riwayat(array['Diterima','Dicuci','Disetrika','Siap Diambil'], array[n - interval '2 days 1 hour', n - interval '1 day 8 hours', n - interval '1 day 2 hours', n - interval '3 hours']),
    '{"lunas":false,"metode":null,"referensi":"","waktu":null}', null);

  -- riwayat lama (sudah selesai): rina 4x, demo 1 4x -> masing-masing 4 stamp
  insert into orders (kode, nama, wa, layanan, berat, items, masuk, status, riwayat, bayar, diambil)
  select
    'WYW-' || lpad(no::text, 3, '0'), nm, w, lay, brt,
    '[{"jenis":"Kaos","qty":8},{"jenis":"Celana panjang","qty":2}]',
    n - make_interval(days => hari),
    'Selesai',
    demo_riwayat(array['Diterima','Selesai'], array[n - make_interval(days => hari), n - make_interval(days => hari - 2)]),
    jsonb_build_object('lunas', true, 'metode', 'Tunai', 'referensi', '', 'waktu', n - make_interval(days => hari - 2)),
    jsonb_build_object('waktu', n - make_interval(days => hari - 2), 'cocok', true, 'catatan', '')
  from (values
    (8, 'Rina', '081234500001', 'kering', 4.0, 40),
    (9, 'Rina', '081234500001', 'setrika', 3.0, 30),
    (10, 'Rina', '081234500001', 'kering', 5.0, 20),
    (11, 'Rina', '081234500001', 'setrika', 3.5, 10),
    (13, demo1_nama, demo1_wa, 'setrika', 3.0, 50),
    (14, demo1_nama, demo1_wa, 'kering', 4.0, 38),
    (15, demo1_nama, demo1_wa, 'setrika', 5.0, 25),
    (16, demo1_nama, demo1_wa, 'kering', 6.0, 12)
  ) as v(no, nm, w, lay, brt, hari);

  -- hitung harga semua order contoh
  update orders o set
    subtotal = (h.harga * o.berat)::int,
    biaya_parfum = case when o.parfum then 1000 * ceil(o.berat)::int else 0 end,
    ongkir = case when o.antar and o.layanan <> 'bedcover' and o.berat < 5 then 5000 else 0 end,
    potongan = 0
  from (values ('kering', 6000), ('setrika', 7000), ('express', 12000), ('bedcover', 20000)) h(layanan, harga)
  where o.layanan = h.layanan;
  update orders set total = subtotal + biaya_parfum + ongkir - potongan where true;

  -- pesanan online
  insert into pesanan (kode, nama, wa, layanan, perkiraan_berat, parfum, cara, alamat, tanggal, jam, catatan, items, status, riwayat, dibuat) values
  ('PSN-001', 'Wulan', '081234500011', 'setrika', 5, true, 'jemput', 'Jl. Melati No. 12, dekat masjid', current_date + 1, '10.00 – 12.00', 'Ada 1 jaket tebal',
    '[{"jenis":"Kaos","qty":8},{"jenis":"Celana panjang","qty":4},{"jenis":"Jaket","qty":1}]', 'Menunggu',
    demo_riwayat(array['Menunggu'], array[n - interval '1 hour']), n - interval '1 hour'),
  ('PSN-002', 'Reza', '081234500012', 'express', 2, false, 'antar', '', current_date + 1, '08.00 – 10.00', '',
    '[{"jenis":"Kemeja","qty":4},{"jenis":"Celana panjang","qty":2}]', 'Diterima',
    demo_riwayat(array['Menunggu','Diterima'], array[n - interval '3 hours', n - interval '2 hours']), n - interval '3 hours'),
  -- pelanggan demo 2: pesanan jemput menunggu konfirmasi
  ('PSN-003', demo2_nama, demo2_wa, 'kering', 6, false, 'jemput', 'Jl. Contoh Demo No. 9', current_date + 1, '13.00 – 15.00', 'Tolong pisah baju putih',
    '[{"jenis":"Kaos","qty":10},{"jenis":"Celana pendek","qty":4},{"jenis":"Handuk","qty":2}]', 'Menunggu',
    demo_riwayat(array['Menunggu'], array[n - interval '30 minutes']), n - interval '30 minutes');

  -- nomor berikutnya: WYW-017 & PSN-004
  perform setval('orders_no', 16);
  perform setval('pesanan_no', 3);
end;
$$;

revoke all on function reset_demo(), demo_riwayat(text[], timestamptz[]) from public, anon, authenticated;
grant execute on function reset_demo() to authenticated;

-- isi data contoh sekarang
select reset_demo();
