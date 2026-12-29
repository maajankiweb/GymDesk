-- ============================================================
-- GymDesk — Complete Supabase Database Setup
-- Paste this entire file into Supabase SQL Editor and click Run.
-- Safe to run multiple times (idempotent).
-- ============================================================

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- ============================================================
-- 1. TABLES
-- ============================================================

-- Gyms (one per gym owner)
create table if not exists public.gyms (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete cascade not null,
  owner_name text not null,
  gym_name text not null,
  city text not null default '',
  phone text not null default '',
  email text not null,
  plan text not null default 'basic' check (plan in ('basic', 'pro')),
  status text not null default 'trial' check (status in ('trial', 'active', 'expired', 'suspended')),
  trial_ends_at timestamptz not null default (now() + interval '14 days'),
  plan_ends_at timestamptz,
  gym_code text unique not null,
  logo_url text,
  plan_prices jsonb not null default '{"1 Month": 1000, "3 Months": 2700, "6 Months": 5000, "12 Months": 9000}'::jsonb,
  upi_id text,
  qr_code_url text,
  payment_note text,
  created_at timestamptz not null default now()
);

-- Safe migrations for existing databases
alter table public.gyms add column if not exists upi_id text;
alter table public.gyms add column if not exists qr_code_url text;
alter table public.gyms add column if not exists payment_note text;

create index if not exists idx_gyms_owner_id on public.gyms(owner_id);
create index if not exists idx_gyms_gym_code on public.gyms(upper(gym_code));

-- Trainers
create table if not exists public.trainers (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid references public.gyms(id) on delete cascade not null,
  name text not null,
  phone text not null default '',
  speciality text not null default '',
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_trainers_gym_id on public.trainers(gym_id);

-- Workout Plans (6-day weekly split stored as JSONB)
create table if not exists public.workout_plans (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid references public.gyms(id) on delete cascade not null,
  name text not null,
  description text not null default '',
  schedule jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_workout_plans_gym_id on public.workout_plans(gym_id);

-- Members
create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid references public.gyms(id) on delete cascade not null,
  name text not null,
  phone text not null,
  gender text not null default 'Male',
  age integer not null default 25,
  plan text not null default '1 Month',
  fee numeric(10, 2) not null default 1000,
  start_date date not null default current_date,
  expiry_date date not null,
  trainer_id uuid references public.trainers(id) on delete set null,
  workout_plan_id uuid references public.workout_plans(id) on delete set null,
  photo_url text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_members_gym_id on public.members(gym_id);
create index if not exists idx_members_phone on public.members(phone);
create index if not exists idx_members_expiry on public.members(expiry_date);

-- Payments
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid references public.gyms(id) on delete cascade not null,
  member_id uuid references public.members(id) on delete cascade not null,
  receipt_no text not null,
  plan text not null,
  amount numeric(10, 2) not null,
  mode text not null default 'UPI' check (mode in ('Cash', 'UPI', 'Card')),
  paid_at timestamptz not null default now(),
  valid_till date not null,
  is_demo boolean not null default false
);

create index if not exists idx_payments_gym_id on public.payments(gym_id);
create index if not exists idx_payments_member_id on public.payments(member_id);
create index if not exists idx_payments_paid_at on public.payments(paid_at);

-- Attendance
create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid references public.gyms(id) on delete cascade not null,
  member_id uuid references public.members(id) on delete cascade not null,
  checked_in_at timestamptz not null default now(),
  is_demo boolean not null default false
);

create index if not exists idx_attendance_gym_id on public.attendance(gym_id);
create index if not exists idx_attendance_member_id on public.attendance(member_id);
create index if not exists idx_attendance_checked_in on public.attendance(checked_in_at);

-- Payment Requests (SaaS subscription renewals awaiting Super Admin approval)
create table if not exists public.payment_requests (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid references public.gyms(id) on delete cascade not null,
  plan text not null check (plan in ('basic', 'pro')),
  amount numeric(10, 2) not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create index if not exists idx_payment_requests_gym_id on public.payment_requests(gym_id);

-- Platform Settings (single row for Razorpay links)
create table if not exists public.platform_settings (
  id integer primary key check (id = 1),
  razorpay_link_499 text not null default '',
  razorpay_link_999 text not null default '',
  updated_at timestamptz not null default now()
);

insert into public.platform_settings (id, razorpay_link_499, razorpay_link_999)
values (1, 'https://rzp.io/rzp/rsYW7o7', 'https://rzp.io/rzp/CRYbLUV')
on conflict (id) do update set
  razorpay_link_499 = excluded.razorpay_link_499,
  razorpay_link_999 = excluded.razorpay_link_999,
  updated_at = now();

-- ============================================================
-- 2. HELPER FUNCTIONS
-- ============================================================

-- Super admin check: true when logged-in user email is ashish@gymdesk.in
create or replace function public.is_super_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select lower(coalesce(auth.jwt() ->> 'email', '')) = 'ashish@gymdesk.in';
$$;

-- Helper: check if the current user owns the given gym
create or replace function public.is_gym_owner(p_gym_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.gyms
    where id = p_gym_id and owner_id = auth.uid()
  );
$$;

grant execute on function public.is_super_admin() to anon, authenticated;
grant execute on function public.is_gym_owner(uuid) to anon, authenticated;

-- ============================================================
-- 3. ROW LEVEL SECURITY (RLS)
-- ============================================================

alter table public.gyms enable row level security;
alter table public.trainers enable row level security;
alter table public.workout_plans enable row level security;
alter table public.members enable row level security;
alter table public.payments enable row level security;
alter table public.attendance enable row level security;
alter table public.payment_requests enable row level security;
alter table public.platform_settings enable row level security;

-- gyms policies
drop policy if exists "gyms_select" on public.gyms;
drop policy if exists "gyms_insert" on public.gyms;
drop policy if exists "gyms_update" on public.gyms;
drop policy if exists "gyms_delete" on public.gyms;

create policy "gyms_select" on public.gyms
  for select using (owner_id = auth.uid() or public.is_super_admin());

create policy "gyms_insert" on public.gyms
  for insert with check (owner_id = auth.uid() or public.is_super_admin());

create policy "gyms_update" on public.gyms
  for update using (owner_id = auth.uid() or public.is_super_admin())
  with check (owner_id = auth.uid() or public.is_super_admin());

create policy "gyms_delete" on public.gyms
  for delete using (public.is_super_admin());

-- trainers policies
drop policy if exists "trainers_all" on public.trainers;
create policy "trainers_all" on public.trainers
  for all using (public.is_gym_owner(gym_id) or public.is_super_admin())
  with check (public.is_gym_owner(gym_id) or public.is_super_admin());

-- workout_plans policies
drop policy if exists "workout_plans_all" on public.workout_plans;
create policy "workout_plans_all" on public.workout_plans
  for all using (public.is_gym_owner(gym_id) or public.is_super_admin())
  with check (public.is_gym_owner(gym_id) or public.is_super_admin());

-- members policies
drop policy if exists "members_all" on public.members;
create policy "members_all" on public.members
  for all using (public.is_gym_owner(gym_id) or public.is_super_admin())
  with check (public.is_gym_owner(gym_id) or public.is_super_admin());

-- payments policies
drop policy if exists "payments_all" on public.payments;
create policy "payments_all" on public.payments
  for all using (public.is_gym_owner(gym_id) or public.is_super_admin())
  with check (public.is_gym_owner(gym_id) or public.is_super_admin());

-- attendance policies
drop policy if exists "attendance_all" on public.attendance;
create policy "attendance_all" on public.attendance
  for all using (public.is_gym_owner(gym_id) or public.is_super_admin())
  with check (public.is_gym_owner(gym_id) or public.is_super_admin());

-- payment_requests policies
drop policy if exists "payment_requests_select" on public.payment_requests;
drop policy if exists "payment_requests_insert" on public.payment_requests;
drop policy if exists "payment_requests_update" on public.payment_requests;
drop policy if exists "payment_requests_delete" on public.payment_requests;

create policy "payment_requests_select" on public.payment_requests
  for select using (public.is_gym_owner(gym_id) or public.is_super_admin());

create policy "payment_requests_insert" on public.payment_requests
  for insert with check (public.is_gym_owner(gym_id) or public.is_super_admin());

create policy "payment_requests_update" on public.payment_requests
  for update using (public.is_super_admin())
  with check (public.is_super_admin());

create policy "payment_requests_delete" on public.payment_requests
  for delete using (public.is_super_admin());

-- platform_settings policies (readable by logged-in users, writable only by super admin)
drop policy if exists "platform_settings_select" on public.platform_settings;
drop policy if exists "platform_settings_write" on public.platform_settings;
drop policy if exists "platform_settings_update" on public.platform_settings;

create policy "platform_settings_select" on public.platform_settings
  for select using (auth.role() = 'authenticated');

create policy "platform_settings_write" on public.platform_settings
  for insert with check (public.is_super_admin());

create policy "platform_settings_update" on public.platform_settings
  for update using (public.is_super_admin())
  with check (public.is_super_admin());

-- ============================================================
-- 4. MEMBER PORTAL RPC (Passwordless lookup by Gym Code + Phone)
-- ============================================================

create or replace function public.member_portal(p_gym_code text, p_phone text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_gym record;
  v_member record;
  v_trainer jsonb;
  v_workout_plan jsonb;
  v_payments jsonb;
  v_attendance jsonb;
  v_clean_phone text;
  v_clean_code text;
begin
  v_clean_code := upper(trim(coalesce(p_gym_code, '')));
  v_clean_phone := right(regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g'), 10);

  if v_clean_code = '' or length(v_clean_phone) < 10 then
    return jsonb_build_object('error', 'Please enter a valid Gym Code and 10-digit mobile number.');
  end if;

  select * into v_gym
  from public.gyms
  where upper(gym_code) = v_clean_code
  limit 1;

  if not found then
    return jsonb_build_object('error', 'Gym Code not found. Please check with your gym owner.');
  end if;

  select * into v_member
  from public.members
  where gym_id = v_gym.id
    and right(regexp_replace(phone, '[^0-9]', '', 'g'), 10) = v_clean_phone
  order by created_at desc
  limit 1;

  if not found then
    return jsonb_build_object('error', 'No member found with this phone number at ' || v_gym.gym_name || '.');
  end if;

  if v_member.trainer_id is not null then
    select jsonb_build_object(
      'id', t.id,
      'name', t.name,
      'phone', t.phone,
      'speciality', t.speciality
    ) into v_trainer
    from public.trainers t
    where t.id = v_member.trainer_id;
  end if;

  if v_member.workout_plan_id is not null then
    select jsonb_build_object(
      'id', wp.id,
      'name', wp.name,
      'description', wp.description,
      'schedule', wp.schedule
    ) into v_workout_plan
    from public.workout_plans wp
    where wp.id = v_member.workout_plan_id;
  end if;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', p.id,
      'receipt_no', p.receipt_no,
      'plan', p.plan,
      'amount', p.amount,
      'mode', p.mode,
      'paid_at', p.paid_at,
      'valid_till', p.valid_till
    ) order by p.paid_at desc
  ), '[]'::jsonb) into v_payments
  from public.payments p
  where p.member_id = v_member.id;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', a.id,
      'checked_in_at', a.checked_in_at
    ) order by a.checked_in_at desc
  ), '[]'::jsonb) into v_attendance
  from public.attendance a
  where a.member_id = v_member.id
    and a.checked_in_at >= date_trunc('month', now());

  return jsonb_build_object(
    'member', jsonb_build_object(
      'id', v_member.id,
      'name', v_member.name,
      'phone', v_member.phone,
      'gender', v_member.gender,
      'age', v_member.age,
      'plan', v_member.plan,
      'fee', v_member.fee,
      'start_date', v_member.start_date,
      'expiry_date', v_member.expiry_date,
      'photo_url', v_member.photo_url
    ),
    'gym', jsonb_build_object(
      'id', v_gym.id,
      'gym_name', v_gym.gym_name,
      'gym_code', v_gym.gym_code,
      'city', v_gym.city,
      'owner_name', v_gym.owner_name,
      'phone', v_gym.phone,
      'logo_url', v_gym.logo_url,
      'plan_prices', v_gym.plan_prices,
      'upi_id', v_gym.upi_id,
      'qr_code_url', v_gym.qr_code_url,
      'payment_note', v_gym.payment_note
    ),
    'trainer', v_trainer,
    'workout_plan', v_workout_plan,
    'payments', v_payments,
    'attendance', v_attendance
  );
end;
$$;

grant execute on function public.member_portal(text, text) to anon, authenticated;

-- ============================================================
-- 5. STORAGE BUCKET ("gym-media")
-- ============================================================

insert into storage.buckets (id, name, public)
values ('gym-media', 'gym-media', true)
on conflict (id) do update set public = true;

drop policy if exists "gym_media_public_read" on storage.objects;
drop policy if exists "gym_media_auth_upload" on storage.objects;
drop policy if exists "gym_media_auth_update" on storage.objects;
drop policy if exists "gym_media_auth_delete" on storage.objects;

create policy "gym_media_public_read" on storage.objects
  for select using (bucket_id = 'gym-media');

create policy "gym_media_auth_upload" on storage.objects
  for insert with check (bucket_id = 'gym-media' and auth.role() = 'authenticated');

create policy "gym_media_auth_update" on storage.objects
  for update using (bucket_id = 'gym-media' and auth.role() = 'authenticated');

create policy "gym_media_auth_delete" on storage.objects
  for delete using (bucket_id = 'gym-media' and auth.role() = 'authenticated');
