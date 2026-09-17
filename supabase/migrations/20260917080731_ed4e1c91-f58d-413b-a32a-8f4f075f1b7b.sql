create type public.app_role as enum ('chief_warden', 'warden', 'student', 'watchman');
create type public.permission_type as enum ('outing', 'home_going', 'others');
create type public.permission_status as enum ('pending', 'approved', 'rejected', 'cancelled', 'outside', 'completed', 'late_return');
create type public.scan_type as enum ('exit', 'return');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
grant select, insert, update, delete on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role);
$$;
create policy "Users can view their roles" on public.user_roles for select to authenticated using (auth.uid() = user_id or public.has_role(auth.uid(), 'chief_warden'));
create policy "Chief wardens manage roles" on public.user_roles for all to authenticated using (public.has_role(auth.uid(), 'chief_warden')) with check (public.has_role(auth.uid(), 'chief_warden'));

create table public.profiles (
  id uuid primary key,
  full_name text not null default '',
  email text not null default '',
  phone text,
  avatar_url text,
  must_change_password boolean not null default false,
  onboarding_complete boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Profiles can be viewed by owner or chief warden" on public.profiles for select to authenticated using (auth.uid() = id or public.has_role(auth.uid(), 'chief_warden'));
create policy "Users can create their own profile" on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy "Profiles can be updated by owner or chief warden" on public.profiles for update to authenticated using (auth.uid() = id or public.has_role(auth.uid(), 'chief_warden')) with check (auth.uid() = id or public.has_role(auth.uid(), 'chief_warden'));
create policy "Chief wardens can remove profiles" on public.profiles for delete to authenticated using (public.has_role(auth.uid(), 'chief_warden'));

create table public.hostel_blocks (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  gender text not null default 'mixed',
  floors integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.hostel_blocks to authenticated;
grant all on public.hostel_blocks to service_role;
alter table public.hostel_blocks enable row level security;
create policy "Authenticated users can view hostel blocks" on public.hostel_blocks for select to authenticated using (true);
create policy "Chief wardens manage hostel blocks" on public.hostel_blocks for all to authenticated using (public.has_role(auth.uid(), 'chief_warden')) with check (public.has_role(auth.uid(), 'chief_warden'));

create table public.wardens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  employee_id text not null unique,
  full_name text not null,
  email text not null,
  phone text not null,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.wardens to authenticated;
grant all on public.wardens to service_role;
alter table public.wardens enable row level security;
create policy "Wardens can view their own record" on public.wardens for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(), 'chief_warden'));
create policy "Chief wardens manage wardens" on public.wardens for all to authenticated using (public.has_role(auth.uid(), 'chief_warden')) with check (public.has_role(auth.uid(), 'chief_warden'));

create table public.chief_warden (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique,
  title text not null default 'Chief Warden',
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.chief_warden to authenticated;
grant all on public.chief_warden to service_role;
alter table public.chief_warden enable row level security;
create policy "Chief wardens can view their record" on public.chief_warden for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(), 'chief_warden'));
create policy "Chief wardens manage chief warden records" on public.chief_warden for all to authenticated using (public.has_role(auth.uid(), 'chief_warden')) with check (public.has_role(auth.uid(), 'chief_warden'));

create table public.watchmen (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  employee_id text not null unique,
  full_name text not null,
  email text not null,
  phone text not null,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.watchmen to authenticated;
grant all on public.watchmen to service_role;
alter table public.watchmen enable row level security;
create policy "Watchmen can view their own record" on public.watchmen for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(), 'chief_warden'));
create policy "Chief wardens manage watchmen" on public.watchmen for all to authenticated using (public.has_role(auth.uid(), 'chief_warden')) with check (public.has_role(auth.uid(), 'chief_warden'));

create table public.warden_blocks (
  warden_id uuid not null references public.wardens(id) on delete cascade,
  block_id uuid not null references public.hostel_blocks(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (warden_id, block_id)
);
grant select, insert, update, delete on public.warden_blocks to authenticated;
grant all on public.warden_blocks to service_role;
alter table public.warden_blocks enable row level security;
create policy "Users can view block assignments" on public.warden_blocks for select to authenticated using (true);
create policy "Chief wardens manage block assignments" on public.warden_blocks for all to authenticated using (public.has_role(auth.uid(), 'chief_warden')) with check (public.has_role(auth.uid(), 'chief_warden'));

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  block_id uuid not null references public.hostel_blocks(id) on delete cascade,
  room_number text not null,
  floor integer not null default 1,
  capacity integer not null default 4,
  occupied integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (block_id, room_number)
);
grant select, insert, update, delete on public.rooms to authenticated;
grant all on public.rooms to service_role;
alter table public.rooms enable row level security;
create policy "Authenticated users can view rooms" on public.rooms for select to authenticated using (true);
create policy "Chief wardens manage rooms" on public.rooms for all to authenticated using (public.has_role(auth.uid(), 'chief_warden')) with check (public.has_role(auth.uid(), 'chief_warden'));

create table public.students (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  usn text not null unique,
  full_name text not null,
  email text not null,
  mobile text not null,
  parent_mobile text not null,
  branch text not null,
  year integer not null,
  block_id uuid references public.hostel_blocks(id) on delete set null,
  room_id uuid references public.rooms(id) on delete set null,
  floor integer not null default 1,
  assigned_warden_id uuid references public.wardens(id) on delete set null,
  photo_url text,
  late_count integer not null default 0,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.students to authenticated;
grant all on public.students to service_role;
alter table public.students enable row level security;
create policy "Students can view their own record" on public.students for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(), 'chief_warden') or exists (select 1 from public.wardens w where w.user_id = auth.uid() and w.id = students.assigned_warden_id));
create policy "Chief wardens manage students" on public.students for all to authenticated using (public.has_role(auth.uid(), 'chief_warden')) with check (public.has_role(auth.uid(), 'chief_warden'));
create policy "Students can update their own profile" on public.students for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create table public.permission_requests (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  permission_type public.permission_type not null,
  destination text not null,
  reason text not null,
  out_at timestamptz not null,
  expected_return_at timestamptz not null,
  emergency_contact text not null,
  status public.permission_status not null default 'pending',
  approved_by uuid,
  approved_at timestamptz,
  rejection_reason text,
  cancelled_by_parent_at timestamptz,
  completed_at timestamptz,
  risk_flag boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.permission_requests to authenticated;
grant all on public.permission_requests to service_role;
alter table public.permission_requests enable row level security;
create policy "Students can view and create their requests" on public.permission_requests for select to authenticated using (exists (select 1 from public.students s where s.id = student_id and (s.user_id = auth.uid() or public.has_role(auth.uid(), 'chief_warden') or exists (select 1 from public.wardens w where w.user_id = auth.uid() and w.id = s.assigned_warden_id))));
create policy "Students can submit requests" on public.permission_requests for insert to authenticated with check (exists (select 1 from public.students s where s.id = student_id and s.user_id = auth.uid()));
create policy "Wardens and chief wardens manage requests" on public.permission_requests for update to authenticated using (public.has_role(auth.uid(), 'chief_warden') or exists (select 1 from public.students s join public.wardens w on w.id = s.assigned_warden_id where s.id = student_id and w.user_id = auth.uid())) with check (public.has_role(auth.uid(), 'chief_warden') or exists (select 1 from public.students s join public.wardens w on w.id = s.assigned_warden_id where s.id = student_id and w.user_id = auth.uid()));
create policy "Chief wardens can remove requests" on public.permission_requests for delete to authenticated using (public.has_role(auth.uid(), 'chief_warden'));

create table public.qr_permissions (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.permission_requests(id) on delete cascade,
  permission_code text not null unique,
  qr_payload text not null unique,
  status text not null default 'active',
  revoked_at timestamptz,
  out_scanned_at timestamptz,
  in_scanned_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.qr_permissions to authenticated;
grant all on public.qr_permissions to service_role;
alter table public.qr_permissions enable row level security;
create policy "Students can view their QR passes" on public.qr_permissions for select to authenticated using (exists (select 1 from public.permission_requests pr join public.students s on s.id = pr.student_id where pr.id = request_id and (s.user_id = auth.uid() or public.has_role(auth.uid(), 'chief_warden') or public.has_role(auth.uid(), 'watchman') or exists (select 1 from public.wardens w where w.user_id = auth.uid() and w.id = s.assigned_warden_id))));
create policy "Wardens and chief wardens manage QR passes" on public.qr_permissions for all to authenticated using (public.has_role(auth.uid(), 'chief_warden') or exists (select 1 from public.permission_requests pr join public.students s on s.id = pr.student_id join public.wardens w on w.id = s.assigned_warden_id where pr.id = request_id and w.user_id = auth.uid())) with check (public.has_role(auth.uid(), 'chief_warden') or exists (select 1 from public.permission_requests pr join public.students s on s.id = pr.student_id join public.wardens w on w.id = s.assigned_warden_id where pr.id = request_id and w.user_id = auth.uid()));

create table public.scan_logs (
  id uuid primary key default gen_random_uuid(),
  qr_permission_id uuid not null references public.qr_permissions(id) on delete cascade,
  watchman_id uuid references public.watchmen(id) on delete set null,
  scan_type public.scan_type not null,
  scanned_at timestamptz not null default now(),
  gps_lat numeric,
  gps_lng numeric,
  device_label text,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.scan_logs to authenticated;
grant all on public.scan_logs to service_role;
alter table public.scan_logs enable row level security;
create policy "Watchmen can view and create scan logs" on public.scan_logs for all to authenticated using (public.has_role(auth.uid(), 'watchman') or public.has_role(auth.uid(), 'chief_warden')) with check (public.has_role(auth.uid(), 'watchman') or public.has_role(auth.uid(), 'chief_warden'));

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  title text not null,
  message text not null,
  notification_type text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.notifications to authenticated;
grant all on public.notifications to service_role;
alter table public.notifications enable row level security;
create policy "Users can view their notifications" on public.notifications for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(), 'chief_warden'));
create policy "Users can mark their notifications read" on public.notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Chief wardens can create notifications" on public.notifications for insert to authenticated with check (public.has_role(auth.uid(), 'chief_warden'));

create table public.misconduct_history (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  permission_request_id uuid references public.permission_requests(id) on delete set null,
  category text not null,
  description text not null,
  severity text not null default 'medium',
  occurred_at timestamptz not null default now(),
  created_by uuid,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.misconduct_history to authenticated;
grant all on public.misconduct_history to service_role;
alter table public.misconduct_history enable row level security;
create policy "Students can view their misconduct history" on public.misconduct_history for select to authenticated using (exists (select 1 from public.students s where s.id = student_id and (s.user_id = auth.uid() or public.has_role(auth.uid(), 'chief_warden') or exists (select 1 from public.wardens w where w.user_id = auth.uid() and w.id = s.assigned_warden_id))));
create policy "Wardens and chief wardens manage misconduct history" on public.misconduct_history for all to authenticated using (public.has_role(auth.uid(), 'chief_warden') or exists (select 1 from public.students s join public.wardens w on w.id = s.assigned_warden_id where s.id = student_id and w.user_id = auth.uid())) with check (public.has_role(auth.uid(), 'chief_warden') or exists (select 1 from public.students s join public.wardens w on w.id = s.assigned_warden_id where s.id = student_id and w.user_id = auth.uid()));

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.audit_logs to authenticated;
grant all on public.audit_logs to service_role;
alter table public.audit_logs enable row level security;
create policy "Chief wardens can view audit logs" on public.audit_logs for select to authenticated using (public.has_role(auth.uid(), 'chief_warden'));
create policy "Authenticated users can create audit logs for themselves" on public.audit_logs for insert to authenticated with check (actor_user_id = auth.uid());

create or replace function public.update_updated_at_column()
returns trigger language plpgsql set search_path = public as $$ begin new.updated_at = now(); return new; end; $$;
create trigger profiles_updated_at before update on public.profiles for each row execute function public.update_updated_at_column();
create trigger hostel_blocks_updated_at before update on public.hostel_blocks for each row execute function public.update_updated_at_column();
create trigger wardens_updated_at before update on public.wardens for each row execute function public.update_updated_at_column();
create trigger watchmen_updated_at before update on public.watchmen for each row execute function public.update_updated_at_column();
create trigger rooms_updated_at before update on public.rooms for each row execute function public.update_updated_at_column();
create trigger students_updated_at before update on public.students for each row execute function public.update_updated_at_column();
create trigger permission_requests_updated_at before update on public.permission_requests for each row execute function public.update_updated_at_column();
create trigger qr_permissions_updated_at before update on public.qr_permissions for each row execute function public.update_updated_at_column();

alter publication supabase_realtime add table public.permission_requests;
alter publication supabase_realtime add table public.qr_permissions;
alter publication supabase_realtime add table public.scan_logs;
alter publication supabase_realtime add table public.notifications;

insert into public.hostel_blocks (id, name, code, gender, floors) values
  ('10000000-0000-0000-0000-000000000001', 'Kaveri Block', 'KVR', 'female', 4),
  ('10000000-0000-0000-0000-000000000002', 'Tungabhadra Block', 'TNG', 'male', 5),
  ('10000000-0000-0000-0000-000000000003', 'Sharavathi Block', 'SHR', 'male', 4);
insert into public.wardens (id, employee_id, full_name, email, phone) values
  ('20000000-0000-0000-0000-000000000001', 'WDR-1042', 'Priya Menon', 'priya.menon@hpms.edu', '+91 98765 40021'),
  ('20000000-0000-0000-0000-000000000002', 'WDR-1057', 'Arjun Kumar', 'arjun.kumar@hpms.edu', '+91 98765 40038');
insert into public.warden_blocks (warden_id, block_id) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001'),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002'),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000003');
insert into public.rooms (id, block_id, room_number, floor, capacity, occupied) values
  ('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'A-204', 2, 4, 3),
  ('30000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002', 'B-312', 3, 4, 4),
  ('30000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000003', 'C-118', 1, 4, 2);
insert into public.students (id, usn, full_name, email, mobile, parent_mobile, branch, year, block_id, room_id, floor, assigned_warden_id, late_count) values
  ('40000000-0000-0000-0000-000000000001', '4MT22AI041', 'Rahul Shetty', 'rahul.shetty@student.hpms.edu', '+91 99887 22110', '+91 99887 22111', 'Artificial Intelligence', 3, '10000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000002', 3, '20000000-0000-0000-0000-000000000002', 2),
  ('40000000-0000-0000-0000-000000000002', '4MT22CS018', 'Ananya Rao', 'ananya.rao@student.hpms.edu', '9988722120', '9988722121', 'Computer Science', 3, '10000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', 2, '20000000-0000-0000-0000-000000000001', 0),
  ('40000000-0000-0000-0000-000000000003', '4MT22EC092', 'Vivek Nair', 'vivek.nair@student.hpms.edu', '9988722130', '9988722131', 'Electronics', 2, '10000000-0000-0000-0000-000000000003', '30000000-0000-0000-0000-000000000003', 1, '20000000-0000-0000-0000-000000000002', 1);
insert into public.permission_requests (id, student_id, permission_type, destination, reason, out_at, expected_return_at, emergency_contact, status, approved_at, risk_flag) values
  ('50000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000001', 'outing', 'Bengaluru City Centre', 'Family function and essentials', now() - interval '2 hours', date_trunc('day', now()) + interval '19 hours', '9988722111', 'outside', now() - interval '3 hours', true),
  ('50000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-000000000002', 'home_going', 'Mysuru', 'Weekend home visit', now() + interval '1 day', date_trunc('day', now()) + interval '1 day 19 hours', '9988722121', 'pending', null, false);
insert into public.qr_permissions (id, request_id, permission_code, qr_payload, status, out_scanned_at) values
  ('60000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001', 'HPMS-OUT-2401', 'hpms://permission/HPMS-OUT-2401', 'out_scanned', now() - interval '2 hours');