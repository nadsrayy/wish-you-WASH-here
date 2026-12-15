-- =========================================================
-- Wish You WASH Here · skema database supabase
-- jalankan sekali di: Supabase > SQL Editor > New query > Run
-- =========================================================

-- nomor urut buat kode nota & pesanan
create sequence if not exists orders_no;
create sequence if not exists pesanan_no;

-- ---------- tabel order (nota) ----------
create table if not exists orders (
  kode text primary key default 'WYW-' || lpad(nextval('orders_no')::text, 3, '0'),
  nama text not null,
  wa text not null,
  layanan text not null check (layanan in ('kering', 'setrika', 'express', 'bedcover')),
  berat numeric not null check (berat > 0),
  parfum boolean not null default false,
  antar boolean not null default false,
  pakai_voucher boolean not null default false,
  items jsonb not null default '[]',
  subtotal integer not null default 0,
  biaya_parfum integer not null default 0,
  ongkir integer not null default 0,
  potongan integer not null default 0,
  total integer not null default 0,
  status text not null default 'Diterima'
    check (status in ('Diterima', 'Dicuci', 'Disetrika', 'Siap Diambil', 'Selesai')),
  riwayat jsonb not null default '[]',
  bayar jsonb not null default '{"lunas": false, "metode": null, "referensi": "", "waktu": null}',
  pengingat jsonb not null default '[]',
  diambil jsonb,
  dari_pesanan text,
  masuk timestamptz not null default now()
);

-- ---------- tabel pesanan online (sebelum ditimbang) ----------
create table if not exists pesanan (
  kode text primary key default 'PSN-' || lpad(nextval('pesanan_no')::text, 3, '0'),
  nama text not null,
  wa text not null,
  layanan text not null check (layanan in ('kering', 'setrika', 'express', 'bedcover')),
  perkiraan_berat numeric not null check (perkiraan_berat > 0),
  parfum boolean not null default false,
  cara text not null check (cara in ('jemput', 'antar')),
  alamat text not null default '',
  tanggal date not null,
  jam text not null,
  catatan text not null default '',
  items jsonb not null default '[]',
  minta_voucher boolean not null default false,
  status text not null default 'Menunggu'
    check (status in ('Menunggu', 'Diterima', 'Dijemput', 'Diproses', 'Ditolak')),
  riwayat jsonb not null default '[]',
  alasan_tolak text not null default '',
  nota_kode text references orders (kode),
  dibuat timestamptz not null default now()
);

create index if not exists orders_masuk_idx on orders (masuk desc);
create index if not exists pesanan_dibuat_idx on pesanan (dibuat desc);

-- ---------- keamanan (row level security) ----------
-- pelanggan (anon) TIDAK bisa baca/ubah tabel langsung,
-- cuma lewat fungsi di bawah yang dicek pakai 4 digit wa.
-- pemilik (login) boleh semuanya.
revoke all on orders, pesanan from anon;
revoke all on sequence orders_no, pesanan_no from anon;
grant select, insert, update, delete on orders, pesanan to authenticated;
grant usage, select on sequence orders_no, pesanan_no to authenticated;

alter table orders enable row level security;
alter table pesanan enable row level security;

drop policy if exists "pemilik kelola order" on orders;
create policy "pemilik kelola order" on orders
  for all to authenticated using (true) with check (true);

drop policy if exists "pemilik kelola pesanan" on pesanan;
create policy "pemilik kelola pesanan" on pesanan
  for all to authenticated using (true) with check (true);

-- ---------- fungsi bantuan ----------
-- 0812xxx / +62 812xxx -> 62812xxx
create or replace function norm_wa(nomor text)
returns text language sql immutable as $$
  select case
    when d like '0%' then '62' || substr(d, 2)
    else d
  end
  from (select regexp_replace(coalesce(nomor, ''), '\D', '', 'g') as d) x;
$$;

-- 4 angka terakhir no. wa
create or replace function empat_digit(nomor text)
returns text language sql immutable as $$
  select right(regexp_replace(coalesce(nomor, ''), '\D', '', 'g'), 4);
$$;

-- stamp card: 5x selesai = 1 voucher, order pakai voucher tidak dapat stamp
create or replace function stamp_pelanggan(p_wa text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'stamp', s,
    'terisi', s % 5,
    'voucher', s / 5 - v
  )
  from (
    select
      count(*) filter (where status = 'Selesai' and not pakai_voucher)::int as s,
      count(*) filter (where pakai_voucher)::int as v
    from orders
    where norm_wa(wa) = norm_wa(p_wa)
  ) x;
$$;

-- ---------- fungsi untuk pelanggan (tanpa login) ----------
-- kirim pesanan dari pesan.html
create or replace function buat_pesanan(d jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare
  kode_baru text;
begin
  if coalesce(trim(d ->> 'nama'), '') = '' then raise exception 'Nama wajib diisi'; end if;
  if length(regexp_replace(coalesce(d ->> 'wa', ''), '\D', '', 'g')) < 9 then raise exception 'Nomor WA tidak valid'; end if;
  if jsonb_array_length(coalesce(d -> 'items', '[]')) = 0 then raise exception 'Rincian pakaian wajib diisi'; end if;
  if (d ->> 'tanggal')::date < current_date then raise exception 'Tanggal sudah lewat'; end if;

  insert into pesanan (nama, wa, layanan, perkiraan_berat, parfum, cara, alamat, tanggal, jam, catatan, items, minta_voucher, riwayat)
  values (
    left(trim(d ->> 'nama'), 80),
    left(d ->> 'wa', 20),
    d ->> 'layanan',
    (d ->> 'perkiraanBerat')::numeric,
    coalesce((d ->> 'parfum')::boolean, false),
    d ->> 'cara',
    left(coalesce(d ->> 'alamat', ''), 300),
    (d ->> 'tanggal')::date,
    left(d ->> 'jam', 30),
    left(coalesce(d ->> 'catatan', ''), 300),
    d -> 'items',
    coalesce((d ->> 'mintaVoucher')::boolean, false),
    jsonb_build_array(jsonb_build_object('status', 'Menunggu', 'waktu', now()))
  )
  returning kode into kode_baru;

  return kode_baru;
end;
$$;

-- lacak pesanan / nota, wajib cocok 4 digit akhir wa
create or replace function lacak(p_kode text, p_empat text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  p pesanan;
  o orders;
begin
  p_kode := upper(trim(p_kode));

  if p_kode like 'PSN-%' then
    select * into p from pesanan where kode = p_kode;
    if p.kode is null or empat_digit(p.wa) <> p_empat then return null; end if;

    -- sudah ditimbang, tampilkan notanya
    if p.nota_kode is not null then
      select * into o from orders where kode = p.nota_kode;
      return jsonb_build_object('jenis', 'order', 'data', to_jsonb(o), 'dariPesanan', p.kode, 'stamp', stamp_pelanggan(o.wa));
    end if;

    return jsonb_build_object('jenis', 'pesanan', 'data', to_jsonb(p));
  end if;

  select * into o from orders where kode = p_kode;
  if o.kode is null or empat_digit(o.wa) <> p_empat then return null; end if;
  return jsonb_build_object('jenis', 'order', 'data', to_jsonb(o), 'dariPesanan', o.dari_pesanan, 'stamp', stamp_pelanggan(o.wa));
end;
$$;

-- pelanggan bilang "sudah bayar", kasir tinggal konfirmasi
create or replace function lapor_bayar(p_kode text, p_empat text, p_metode text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if p_metode not in ('QRIS', 'Transfer') then return false; end if;

  update orders
  set bayar = bayar || jsonb_build_object('menunggu', jsonb_build_object('metode', p_metode, 'waktu', now()))
  where kode = upper(trim(p_kode))
    and empat_digit(wa) = p_empat
    and (bayar ->> 'lunas')::boolean is not true;

  return found;
end;
$$;

-- ---------- hak akses fungsi ----------
revoke all on function norm_wa(text), empat_digit(text), stamp_pelanggan(text), buat_pesanan(jsonb), lacak(text, text), lapor_bayar(text, text, text) from public, anon, authenticated;
grant execute on function buat_pesanan(jsonb), lacak(text, text), lapor_bayar(text, text, text) to anon, authenticated;
grant execute on function stamp_pelanggan(text) to authenticated;

-- ---------- realtime: dashboard langsung tahu kalau ada pesanan baru ----------
do $$
begin
  alter publication supabase_realtime add table pesanan;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table orders;
exception when duplicate_object then null;
end $$;
