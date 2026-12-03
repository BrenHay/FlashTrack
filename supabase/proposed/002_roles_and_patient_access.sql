-- roles fix (Ishan)
-- patients were getting into the therapist pages and therapists couldnt log in
-- therapist = row in therapist_account, patient = row in patient_login
-- add the therapist emails in step 0 before running

begin;

-- 0. list of approved therapist emails
create table if not exists public.therapist_invites (
  email    text primary key,
  added_at timestamptz not null default now()
);

-- make emails lowercase so they match
create or replace function public.lowercase_invite_email()
returns trigger
language plpgsql
as $$
begin
  new.email := lower(trim(new.email));
  return new;
end;
$$;

drop trigger if exists therapist_invites_lowercase on public.therapist_invites;
create trigger therapist_invites_lowercase
  before insert or update on public.therapist_invites
  for each row execute function public.lowercase_invite_email();

-- therapist emails go here
insert into public.therapist_invites (email) values
  ('bpatel@kent.edu')
  -- , ('email@kent.edu')
on conflict (email) do nothing;

-- rls on with no policies so only we can edit this list
alter table public.therapist_invites enable row level security;


-- 1. remove old trigger (it made every new user a therapist)
drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_therapist();


-- 2. remove therapist rows from patients
delete from public.therapist_account ta
using public.patient_login pl
where ta.user_id = pl.user_id;


-- 2b. add therapist rows for current therapists

-- make these optional if they exist
do $$
begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'therapist_account' and column_name = 'password') then
    alter table public.therapist_account alter column password drop not null;
  end if;
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'therapist_account' and column_name = 'patient_id') then
    alter table public.therapist_account alter column patient_id drop not null;
  end if;
end;
$$;

-- anyone on the list or who has patients gets a row
insert into public.therapist_account (user_id, username)
select u.id, coalesce(nullif(u.raw_user_meta_data ->> 'username', ''), split_part(u.email, '@', 1))
from auth.users u
where (
        lower(u.email) in (select email from public.therapist_invites)
        or exists (select 1 from public.patient_profile pp where pp.therapist_id = u.id)
      )
  and not exists (select 1 from public.therapist_account ta where ta.user_id = u.id)
  and not exists (select 1 from public.patient_login pl where pl.user_id = u.id);


-- 3. one role per user
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'patient_login_user_id_key') then
    alter table public.patient_login add constraint patient_login_user_id_key unique (user_id);
  end if;
end;
$$;

create or replace function public.check_single_role()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_table_name = 'patient_login'
     and exists (select 1 from public.therapist_account where user_id = new.user_id) then
    raise exception 'This login is already a therapist, it can''t also be a patient';
  end if;

  if tg_table_name = 'therapist_account'
     and exists (select 1 from public.patient_login where user_id = new.user_id) then
    raise exception 'This login is already a patient, it can''t also be a therapist';
  end if;

  return new;
end;
$$;

drop trigger if exists patient_login_single_role on public.patient_login;
create trigger patient_login_single_role
  before insert or update of user_id on public.patient_login
  for each row execute function public.check_single_role();

drop trigger if exists therapist_account_single_role on public.therapist_account;
create trigger therapist_account_single_role
  before insert or update of user_id on public.therapist_account
  for each row execute function public.check_single_role();


-- 3b. auto add therapists from the list

-- new user with approved email
create or replace function public.handle_therapist_signup()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (select 1 from public.therapist_invites where email = lower(new.email)) then
    insert into public.therapist_account (user_id, username)
    values (new.id, coalesce(nullif(new.raw_user_meta_data ->> 'username', ''), split_part(new.email, '@', 1)))
    on conflict do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists on_therapist_signup on auth.users;
create trigger on_therapist_signup
  after insert on auth.users
  for each row execute function public.handle_therapist_signup();

-- email added for someone who already has an account
create or replace function public.handle_new_invite()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.therapist_account (user_id, username)
  select u.id, coalesce(nullif(u.raw_user_meta_data ->> 'username', ''), split_part(u.email, '@', 1))
  from auth.users u
  where lower(u.email) = new.email
    and not exists (select 1 from public.therapist_account ta where ta.user_id = u.id)
    and not exists (select 1 from public.patient_login pl where pl.user_id = u.id);
  return new;
end;
$$;

drop trigger if exists on_therapist_invite on public.therapist_invites;
create trigger on_therapist_invite
  after insert on public.therapist_invites
  for each row execute function public.handle_new_invite();


-- 4. helper functions for the policies

create or replace function public.is_therapist()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.therapist_account where user_id = (select auth.uid()));
$$;

create or replace function public.is_patient()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.patient_login where user_id = (select auth.uid()));
$$;

create or replace function public.my_patient_id()
returns public.patient_login.patient_id%type
language sql stable security definer set search_path = ''
as $$
  select patient_id from public.patient_login where user_id = (select auth.uid());
$$;

-- true if the patient belongs to the logged in therapist
create or replace function public.owns_patient(pid public.patient_profile.patient_id%type)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.patient_profile
    where patient_id = pid
      and therapist_id = (select auth.uid())
  ) and public.is_therapist();
$$;

revoke execute on function public.is_therapist, public.is_patient, public.my_patient_id,
  public.owns_patient from anon, public;
grant execute on function public.is_therapist, public.is_patient, public.my_patient_id,
  public.owns_patient to authenticated;


-- 5. drop old policies
do $$
declare
  p record;
begin
  for p in
    select policyname, tablename from pg_policies
    where schemaname = 'public'
      and tablename in ('therapist_account', 'patient_login', 'patient_profile',
                        'session', 'therapy', 'comments')
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end;
$$;

alter table public.therapist_account enable row level security;
alter table public.patient_login     enable row level security;
alter table public.patient_profile   enable row level security;
alter table public.session           enable row level security;
alter table public.therapy           enable row level security;
alter table public.comments          enable row level security;


-- 6. policies

-- therapist_account
create policy "therapist_account: read own" on public.therapist_account
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "therapist_account: update own" on public.therapist_account
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- patient_login
create policy "patient_login: read own" on public.patient_login
  for select to authenticated
  using (user_id = (select auth.uid()));

-- patient_profile
create policy "patient_profile: therapist manages own" on public.patient_profile
  for all to authenticated
  using (public.is_therapist() and therapist_id = (select auth.uid()))
  with check (public.is_therapist() and therapist_id = (select auth.uid()));

create policy "patient_profile: patient reads own" on public.patient_profile
  for select to authenticated
  using (patient_id = public.my_patient_id());

-- session
create policy "session: therapist manages own patients" on public.session
  for all to authenticated
  using (public.owns_patient(patient_id))
  with check (public.owns_patient(patient_id));

create policy "session: patient reads own" on public.session
  for select to authenticated
  using (patient_id = public.my_patient_id());

-- therapy (patients can read it for the names)
create policy "therapy: signed-in users read" on public.therapy
  for select to authenticated
  using (public.is_therapist() or public.is_patient());

create policy "therapy: therapists add" on public.therapy
  for insert to authenticated
  with check (public.is_therapist());

create policy "therapy: therapists edit" on public.therapy
  for update to authenticated
  using (public.is_therapist())
  with check (public.is_therapist());

create policy "therapy: therapists delete" on public.therapy
  for delete to authenticated
  using (public.is_therapist());

-- comments
create policy "comments: read on own patient or own profile" on public.comments
  for select to authenticated
  using (public.owns_patient(patient_id) or patient_id = public.my_patient_id());

create policy "comments: add on own patient or own profile" on public.comments
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (public.owns_patient(patient_id) or patient_id = public.my_patient_id())
  );

create policy "comments: delete own" on public.comments
  for delete to authenticated
  using (user_id = (select auth.uid()));


-- 7. patient sign up with invite code (the patient id)

-- check if the code works before signing up
create or replace function public.invite_code_valid(code text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.patient_profile pp
    where pp.patient_id::text = code
      and not exists (select 1 from public.patient_login pl where pl.patient_id = pp.patient_id)
  );
$$;

revoke execute on function public.invite_code_valid from public;
grant execute on function public.invite_code_valid to anon, authenticated;

-- link new user to the patient if the code is valid and not used
create or replace function public.handle_patient_signup()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  code text := nullif(trim(new.raw_user_meta_data ->> 'invite_code'), '');
  pid  public.patient_profile.patient_id%type;
begin
  if code is null then
    return new;
  end if;

  select pp.patient_id into pid
  from public.patient_profile pp
  where pp.patient_id::text = code
    and not exists (select 1 from public.patient_login pl where pl.patient_id = pp.patient_id);

  if pid is not null then
    insert into public.patient_login (user_id, patient_id) values (new.id, pid);
  end if;

  return new;
end;
$$;

drop trigger if exists on_patient_signup on auth.users;
create trigger on_patient_signup
  after insert on auth.users
  for each row execute function public.handle_patient_signup();


-- 8. drop password column, supabase auth already has passwords
alter table public.therapist_account drop column if exists password;

commit;


-- to add a therapist later:

--   insert into public.therapist_invites (email) values ('new.therapist@kent.edu');

-- patients just sign up with their invite code


-- check roles
select u.email,
       case
         when t.user_id is not null and p.user_id is not null then 'BOTH (fix this)'
         when t.user_id is not null then 'therapist'
         when p.user_id is not null then 'patient'
         else 'no role'
       end as role
from auth.users u
left join public.therapist_account t on t.user_id = u.id
left join public.patient_login     p on p.user_id = u.id
order by role, u.email;

-- check policies:
--   select tablename, policyname, cmd from pg_policies
--   where schemaname = 'public' order by tablename;
