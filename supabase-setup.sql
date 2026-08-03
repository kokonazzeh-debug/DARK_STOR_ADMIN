-- ============================================================
-- DARK STORE | إعداد قاعدة بيانات Supabase
-- نفس الملف الموجود في مجلد Store (نفس قاعدة البيانات)
-- شغّل هذا الملف مرة واحدة من SQL Editor داخل لوحة Supabase
-- لو شغّلته تاني هيمسح الألعاب والعروض ويعيد إدخالها (الطلبات محفوظة)
-- ============================================================

-- 1) إنشاء الجداول
create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  emoji text default '🎮',
  section text default 'free_fire',
  whatsapp text default '201204733638',
  created_at timestamptz default now()
);

create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  game_id uuid references public.games(id) on delete cascade,
  title text not null,
  emoji text default '🎁',
  base_price numeric not null default 0,
  discount numeric not null default 0,
  price numeric not null default 0,
  created_at timestamptz default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  label text not null,
  number text not null,
  created_at timestamptz default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer text not null,
  player_id text,
  game_title text,
  offer_title text,
  amount numeric,
  receipt_url text,
  status text default 'pending',
  created_at timestamptz default now()
);

-- 2) إتاحة الوصول عبر anon key (تعطيل RLS — مناسب للاستخدام الشخصي)
alter table public.games disable row level security;
alter table public.offers disable row level security;
alter table public.payments disable row level security;
alter table public.orders disable row level security;

-- 3) مجلد الصور (Bucket) + السماح بالرفع والقراءة
insert into storage.buckets (id, name, public)
values ('receipts', 'receipts', true)
on conflict (id) do nothing;

drop policy if exists "receipts_public" on storage.objects;
create policy "receipts_public" on storage.objects
for all using (bucket_id = 'receipts') with check (bucket_id = 'receipts');

-- 4) البيانات الأساسية (يُعاد ضبطها كل مرة)
delete from public.games;

insert into public.games (name, emoji, section, whatsapp) values
('فري فاير', '🔥', 'free_fire', '201204733638'),
('ببجي موبايل', '🎯', 'pubg', '201204733638'),
('البرمجة والسكربتات', '🤖', 'programming', '201038360794');

-- شدات فري فاير (13 عرض بالأسعار والخصم 5.88%)
insert into public.offers (game_id, title, emoji, base_price, discount, price)
select id, '30 شده', '🧨', 25.49, 5.88, 23 from public.games where name = 'فري فاير';

insert into public.offers (game_id, title, emoji, base_price, discount, price)
select id, '60 شده', '💎', 50.99, 5.88, 47 from public.games where name = 'فري فاير';

insert into public.offers (game_id, title, emoji, base_price, discount, price)
select id, '60 + 300 شده', '🔥', 254.99, 5.88, 239 from public.games where name = 'فري فاير';

insert into public.offers (game_id, title, emoji, base_price, discount, price)
select id, '60 + 600 شده', '⚡', 509.99, 5.88, 479 from public.games where name = 'فري فاير';

insert into public.offers (game_id, title, emoji, base_price, discount, price)
select id, '300 + 1500 شده', '👑', 1274.99, 5.88, 1199 from public.games where name = 'فري فاير';

insert into public.offers (game_id, title, emoji, base_price, discount, price)
select id, '850 + 3000 شده', '💥', 2549.99, 5.88, 2399 from public.games where name = 'فري فاير';

insert into public.offers (game_id, title, emoji, base_price, discount, price)
select id, '2100 + 6000 شده', '🚀', 5099.99, 5.88, 4799 from public.games where name = 'فري فاير';

insert into public.offers (game_id, title, emoji, base_price, discount, price)
select id, '4200 + 12000 شده', '🌟', 10199.99, 5.88, 9599 from public.games where name = 'فري فاير';

insert into public.offers (game_id, title, emoji, base_price, discount, price)
select id, '6300 + 18000 شده', '🏆', 15299.99, 5.88, 14399 from public.games where name = 'فري فاير';

insert into public.offers (game_id, title, emoji, base_price, discount, price)
select id, '8400 + 24000 شده', '🦅', 20399.99, 5.88, 19199 from public.games where name = 'فري فاير';

insert into public.offers (game_id, title, emoji, base_price, discount, price)
select id, '10500 + 30000 شده', '🎇', 25499.99, 5.88, 23999 from public.games where name = 'فري فاير';

insert into public.offers (game_id, title, emoji, base_price, discount, price)
select id, '12600 + 36000 شده', '💫', 30599.99, 5.88, 28799 from public.games where name = 'فري فاير';

insert into public.offers (game_id, title, emoji, base_price, discount, price)
select id, '21000 + 60000 شده', '🌌', 50999.99, 5.88, 47999 from public.games where name = 'فري فاير';

-- عروض ببجي (أسعار أولية قابلة للتعديل من لوحة التحكم)
insert into public.offers (game_id, title, emoji, base_price, discount, price)
select id, '60 UC', '🪂', 12.99, 5.88, 12 from public.games where name = 'ببجي موبايل';

insert into public.offers (game_id, title, emoji, base_price, discount, price)
select id, '180 + 10 UC', '🔫', 25.49, 5.88, 23 from public.games where name = 'ببجي موبايل';

insert into public.offers (game_id, title, emoji, base_price, discount, price)
select id, '325 + 15 UC', '🎯', 42.99, 5.88, 40 from public.games where name = 'ببجي موبايل';

insert into public.offers (game_id, title, emoji, base_price, discount, price)
select id, '660 + 30 UC', '💎', 84.99, 5.88, 79 from public.games where name = 'ببجي موبايل';

insert into public.offers (game_id, title, emoji, base_price, discount, price)
select id, '1800 + 180 UC', '🚁', 212.49, 5.88, 199 from public.games where name = 'ببجي موبايل';

insert into public.offers (game_id, title, emoji, base_price, discount, price)
select id, '3850 + 400 UC', '👑', 424.99, 5.88, 399 from public.games where name = 'ببجي موبايل';

insert into public.offers (game_id, title, emoji, base_price, discount, price)
select id, '8100 + 800 UC', '🏆', 849.99, 5.88, 799 from public.games where name = 'ببجي موبايل';

-- عروض قسم البرمجة (قابلة للتعديل من لوحة التحكم)
insert into public.offers (game_id, title, emoji, base_price, discount, price)
select id, 'بوت واتساب رد تلقائي', '🤖', 150, 5.88, 141 from public.games where name = 'البرمجة والسكربتات';

insert into public.offers (game_id, title, emoji, base_price, discount, price)
select id, 'بوت تيليجرام احترافي', '✈️', 200, 5.88, 188 from public.games where name = 'البرمجة والسكربتات';

insert into public.offers (game_id, title, emoji, base_price, discount, price)
select id, 'سكربت ترندات الحب', '💘', 75, 5.88, 70 from public.games where name = 'البرمجة والسكربتات';

insert into public.offers (game_id, title, emoji, base_price, discount, price)
select id, 'أداة سحب وإيداع للألعاب', '🛠️', 250, 5.88, 235 from public.games where name = 'البرمجة والسكربتات';

insert into public.offers (game_id, title, emoji, base_price, discount, price)
select id, 'سكربت إدارة سيرفر ديسكورد', '🖥️', 300, 5.88, 282 from public.games where name = 'البرمجة والسكربتات';

insert into public.offers (game_id, title, emoji, base_price, discount, price)
select id, 'تصميم متجر إلكتروني كامل', '🌐', 500, 5.88, 470 from public.games where name = 'البرمجة والسكربتات';

insert into public.offers (game_id, title, emoji, base_price, discount, price)
select id, 'بوت أوامر متعددة (Multitool)', '⚙️', 180, 5.88, 169 from public.games where name = 'البرمجة والسكربتات';

-- 5) أرقام الدفع (عدّل الأرقام من لوحة التحكم أو من هنا)
insert into public.payments (name, label, number) values
('vodafone', 'فودافون كاش', '01204733638'),
('orange', 'أورنج كاش', '01000000000'),
('instapay', 'انستا باي', '01204733638')
on conflict (name) do update set number = excluded.number, label = excluded.label;
