-- roles fix (Ishan)
-- patients were getting into the therapist pages and therapists couldnt log in
-- therapist = row in therapist_account, patient = row in patient_login
-- already ran this in supabase on 12/2, dont run it again


-- approved therapist emails
create table therapist_invites (
  email text primary key,
  added_at timestamptz default now()
);

alter table therapist_invites enable row level security;

insert into therapist_invites (email) values ('bpatel@kent.edu');

-- give the current therapists a therapist_account row
insert into therapist_account (user_id, username)
select id, split_part(email, '@', 1)
from auth.users
where email in (select email from therapist_invites)
  and id not in (select user_id from therapist_account)
  and id not in (select user_id from patient_login);

-- one login per patient
alter table patient_login add constraint patient_login_user_id_key unique (user_id);


-- stop someone from being a therapist and a patient
create or replace function check_single_role()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_table_name = 'patient_login'
     and exists (select 1 from public.therapist_account where user_id = new.user_id) then
    raise exception 'already a therapist';
  end if;

  if tg_table_name = 'therapist_account'
     and exists (select 1 from public.patient_login where user_id = new.user_id) then
    raise exception 'already a patient';
  end if;

  return new;
end;
$$;

create trigger patient_login_single_role
  before insert or update on patient_login
  for each row execute function check_single_role();

create trigger therapist_account_single_role
  before insert or update on therapist_account
  for each row execute function check_single_role();


-- make invite emails lowercase
create or replace function lowercase_invite_email()
returns trigger
language plpgsql
as $$
begin
  new.email := lower(trim(new.email));
  return new;
end;
$$;

create trigger therapist_invites_lowercase
  before insert or update on therapist_invites
  for each row execute function lowercase_invite_email();


-- new user with an approved email becomes a therapist
create or replace function handle_therapist_signup()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (select 1 from public.therapist_invites where email = lower(new.email)) then
    insert into public.therapist_account (user_id, username)
    values (new.id, split_part(new.email, '@', 1));
  end if;
  return new;
end;
$$;

create trigger on_therapist_signup
  after insert on auth.users
  for each row execute function handle_therapist_signup();

-- email added to the list for someone who already has an account
create or replace function handle_new_invite()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.therapist_account (user_id, username)
  select id, split_part(email, '@', 1)
  from auth.users
  where lower(email) = new.email
    and id not in (select user_id from public.therapist_account)
    and id not in (select user_id from public.patient_login);
  return new;
end;
$$;

create trigger on_therapist_invite
  after insert on therapist_invites
  for each row execute function handle_new_invite();


-- helper functions for the policies
-- (security definer so they can read the role tables without rls getting in the way)
create or replace function is_therapist()
returns boolean
language sql security definer set search_path = ''
as $$
  select exists (select 1 from public.therapist_account where user_id = auth.uid());
$$;

create or replace function is_patient()
returns boolean
language sql security definer set search_path = ''
as $$
  select exists (select 1 from public.patient_login where user_id = auth.uid());
$$;

create or replace function my_patient_id()
returns uuid
language sql security definer set search_path = ''
as $$
  select patient_id from public.patient_login where user_id = auth.uid();
$$;

create or replace function owns_patient(pid uuid)
returns boolean
language sql security definer set search_path = ''
as $$
  select public.is_therapist() and exists (
    select 1 from public.patient_profile
    where patient_id = pid and therapist_id = auth.uid()
  );
$$;

revoke execute on function is_therapist, is_patient, my_patient_id, owns_patient from anon, public;
grant execute on function is_therapist, is_patient, my_patient_id, owns_patient to authenticated;


-- remove cody's old policies (replaced below)
drop policy "patients can read own login" on patient_login;
drop policy "Allows therapists to manage their patients" on patient_profile;
drop policy "patients read own profile" on patient_profile;
drop policy "patients read own sessions" on session;

-- comments and therapy had rls off
alter table comments enable row level security;
alter table therapy enable row level security;


-- therapist_account
create policy "therapist_account: read own" on therapist_account
  for select to authenticated
  using (user_id = auth.uid());

create policy "therapist_account: update own" on therapist_account
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- patient_login
create policy "patient_login: read own" on patient_login
  for select to authenticated
  using (user_id = auth.uid());

-- patient_profile
create policy "patient_profile: therapist manages own" on patient_profile
  for all to authenticated
  using (is_therapist() and therapist_id = auth.uid())
  with check (is_therapist() and therapist_id = auth.uid());

create policy "patient_profile: patient reads own" on patient_profile
  for select to authenticated
  using (patient_id = my_patient_id());

-- session
create policy "session: therapist manages own patients" on session
  for all to authenticated
  using (owns_patient(patient_id))
  with check (owns_patient(patient_id));

create policy "session: patient reads own" on session
  for select to authenticated
  using (patient_id = my_patient_id());

-- therapy (patients can read it for the names)
create policy "therapy: signed-in users read" on therapy
  for select to authenticated
  using (is_therapist() or is_patient());

create policy "therapy: therapists add" on therapy
  for insert to authenticated
  with check (is_therapist());

create policy "therapy: therapists edit" on therapy
  for update to authenticated
  using (is_therapist())
  with check (is_therapist());

create policy "therapy: therapists delete" on therapy
  for delete to authenticated
  using (is_therapist());

-- comments
create policy "comments: read on own patient or own profile" on comments
  for select to authenticated
  using (owns_patient(patient_id) or patient_id = my_patient_id());

create policy "comments: add on own patient or own profile" on comments
  for insert to authenticated
  with check (user_id = auth.uid() and (owns_patient(patient_id) or patient_id = my_patient_id()));

create policy "comments: delete own" on comments
  for delete to authenticated
  using (user_id = auth.uid());


-- patient sign up with invite code (the patient id)

-- check if the code works before signing up
create or replace function invite_code_valid(code text)
returns boolean
language sql security definer set search_path = ''
as $$
  select exists (
    select 1 from public.patient_profile
    where patient_id::text = code
      and patient_id not in (select patient_id from public.patient_login)
  );
$$;

grant execute on function invite_code_valid to anon, authenticated;

-- link the new user to the patient if the code is valid and not used
create or replace function handle_patient_signup()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  code text := new.raw_user_meta_data ->> 'invite_code';
begin
  if code is not null and public.invite_code_valid(code) then
    insert into public.patient_login (user_id, patient_id) values (new.id, code::uuid);
  end if;
  return new;
end;
$$;

create trigger on_patient_signup
  after insert on auth.users
  for each row execute function handle_patient_signup();


-- add a therapist later:
--   insert into therapist_invites (email) values ('name@kent.edu');
-- patients just sign up with their invite code

-- check roles:
--   select u.email, t.user_id is not null as therapist, p.user_id is not null as patient
--   from auth.users u
--   left join therapist_account t on t.user_id = u.id
--   left join patient_login p on p.user_id = u.id;
