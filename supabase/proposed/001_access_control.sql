-- FlashTrack access control (proposed, review before running)
-- Therapists only see their own patients and sessions. No supervisors, any email allowed.
-- Before running: remove any existing policies broader than these, since policies add up.

begin;

-- Link each therapist_account row to its Supabase login
alter table public.therapist_account
  add column if not exists id uuid unique references auth.users (id) on delete cascade;

-- Rows are created by the trigger below, which only fills id and username
alter table public.therapist_account alter column patient_id drop not null;
alter table public.therapist_account alter column password drop not null;

-- Once the old test row is removed, make id the primary key:
-- alter table public.therapist_account drop constraint therapist_account_pkey;
-- alter table public.therapist_account add primary key (id);

-- Supabase Auth stores passwords securely, so this copy should go:
-- alter table public.therapist_account drop column password;

-- Owning therapist on patients and sessions
alter table public.patient_profile
  add column if not exists therapist_id uuid references public.therapist_account (id);

alter table public.session
  add column if not exists therapist_id uuid references public.therapist_account (id);

create index if not exists patient_profile_therapist_idx on public.patient_profile (therapist_id);
create index if not exists session_therapist_idx         on public.session (therapist_id);

-- Row level security
alter table public.therapist_account enable row level security;
alter table public.patient_profile   enable row level security;
alter table public.session           enable row level security;
alter table public.therapy           enable row level security;

-- therapist_account
create policy "therapists: read own account" on public.therapist_account
  for select to authenticated
  using (id = (select auth.uid()));

create policy "therapists: update own account" on public.therapist_account
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- patient_profile
create policy "patients: therapist manages own" on public.patient_profile
  for all to authenticated
  using (therapist_id = (select auth.uid()))
  with check (therapist_id = (select auth.uid()));

-- session
create policy "sessions: therapist manages own" on public.session
  for all to authenticated
  using (therapist_id = (select auth.uid()))
  with check (therapist_id = (select auth.uid()));

-- therapy
create policy "therapy: signed-in users read" on public.therapy
  for select to authenticated
  using (true);

-- Create a therapist_account row for each new login
create or replace function public.handle_new_therapist()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.therapist_account (id, username)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'username', ''), split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_therapist();

commit;
