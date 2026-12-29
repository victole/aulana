-- Full schema. Multi-tenant: every business table carries institute_id.
-- Amounts in whole pesos (ARS), no cents.

create table if not exists institutes (
  id serial primary key,
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists roles (
  id serial primary key,
  institute_id int not null references institutes on delete cascade,
  key text not null,                       -- admin | teacher | parent | student | custom
  name text not null,
  permissions text[] not null default '{}',
  unique (institute_id, key)
);

create table if not exists families (
  id serial primary key,
  institute_id int not null references institutes on delete cascade,
  name text not null,
  phone text,                               -- contact WhatsApp, international format 549...
  email text,
  created_at timestamptz not null default now()
);

create table if not exists users (
  id serial primary key,
  institute_id int not null references institutes on delete cascade,
  email text not null,                      -- unique per institute (index below)
  password_hash text not null,
  name text not null,
  phone text,
  role_id int not null references roles,
  family_id int references families on delete set null,   -- parents
  onboarding_done boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists courses (
  id serial primary key,
  institute_id int not null references institutes on delete cascade,
  name text not null,
  teacher_id int references users on delete set null,
  schedule text,
  monthly_fee int not null default 0,
  enrollment_fee int not null default 0
);

create table if not exists students (
  id serial primary key,
  institute_id int not null references institutes on delete cascade,
  family_id int not null references families on delete cascade,
  course_id int references courses on delete set null,
  user_id int references users on delete set null,          -- student login (optional)
  name text not null,
  birthdate date,
  active boolean not null default true,
  enrolled_at date not null default current_date
);
create index if not exists students_family on students (family_id);
create index if not exists students_course on students (course_id);

create table if not exists promotions (
  id serial primary key,
  institute_id int not null references institutes on delete cascade,
  name text not null,
  active boolean not null default true,
  scope text not null check (scope in ('family', 'course', 'student')),
  target_id int,                            -- null = every family
  min_siblings int not null default 1,
  from_position int not null default 1,
  applies_to text not null check (applies_to in ('monthly', 'enrollment', 'both')),
  discount_type text not null check (discount_type in ('percent', 'fixed')),
  value int not null check (value >= 0)
);

-- Account ledger: one row per student + kind + period. The payment lives in the same row.
create table if not exists charges (
  id serial primary key,
  institute_id int not null references institutes on delete cascade,
  student_id int not null references students on delete cascade,
  family_id int not null references families on delete cascade,
  kind text not null check (kind in ('enrollment', 'monthly')),
  period text not null,                     -- '2027' (enrollment) or '2027-03' (monthly)
  base int not null,
  discount int not null default 0,
  amount int not null,
  promo text,
  due_date date not null,
  status text not null default 'pending' check (status in ('pending', 'paid')),
  paid_at timestamptz,
  payment_method text,                      -- mercadopago | cash | demo
  payment_ref text,
  created_at timestamptz not null default now(),
  unique (student_id, kind, period)
);
create index if not exists charges_inst_status on charges (institute_id, status);
create index if not exists charges_family on charges (family_id);

create table if not exists documents (
  id serial primary key,
  institute_id int not null references institutes on delete cascade,
  course_id int not null references courses on delete cascade,
  student_id int references students on delete cascade,    -- submissions only
  uploaded_by int references users on delete set null,
  kind text not null check (kind in ('material', 'submission')),
  title text not null,
  file_path text not null,                  -- private storage pathname: <slug>/documents/course-<id>/...
  size int not null default 0,              -- bytes, for per-institute storage usage
  created_at timestamptz not null default now()
);
create index if not exists documents_course on documents (course_id);

create table if not exists notifications (
  id serial primary key,
  institute_id int not null references institutes on delete cascade,
  family_id int references families on delete set null,
  phone text,
  body text not null,
  status text not null,                     -- sent | simulated | error
  error text,
  created_at timestamptz not null default now()
);

-- Per-institute settings (editable by admins at /settings)
alter table institutes
  add column if not exists logo_url text,                         -- null = default logo
  add column if not exists phone text,
  add column if not exists email text,
  add column if not exists address text,
  add column if not exists monthly_due_day int not null default 10 check (monthly_due_day between 1 and 28),
  add column if not exists enrollment_due text not null default '03-01'; -- MM-DD

-- Fuzzy, accent-insensitive search ("benjamin" finds "Benjamín", "benjamn" too). Both extensions exist on Neon.
create extension if not exists unaccent;
create extension if not exists pg_trgm;
-- 1 = contains the query; otherwise trigram word similarity (0..1). Empty query matches everything.
-- ponytail: sequential scan, fine for thousands of rows; add a trigram index on an immutable unaccent wrapper beyond that
create or replace function search_score(q text, txt text) returns real language sql stable as $$
  select case
    when coalesce(q, '') = '' then 1
    when unaccent(lower(coalesce(txt, ''))) like '%' || unaccent(lower(q)) || '%' then 1
    else word_similarity(unaccent(lower(q)), unaccent(lower(coalesce(txt, ''))))
  end
$$;

-- Multi-tenant by subdomain: <slug>.aulana.cloud. Emails are unique per institute, not globally.
alter table institutes add column if not exists slug text unique;
alter table users drop constraint if exists users_email_key;
create unique index if not exists users_institute_email on users (institute_id, email);

-- Per-institute private storage (Dec 2026): documents keep a storage pathname instead of a public URL.
-- Safe to re-run; the url column only existed while documents were still empty.
alter table documents drop column if exists url;
alter table documents add column if not exists file_path text not null;
alter table documents add column if not exists size int not null default 0;
