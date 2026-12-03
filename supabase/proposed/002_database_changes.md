# Database changes for the sign-in issue

**Branch:** role-based-login
**SQL file:** `supabase/proposed/002_roles_and_patient_access.sql`

## What's the problem

When a patient signs in through the therapist portal, the app treats them like a therapist and lets them into the therapist pages. The database has no way to tell a therapist from a patient. Every logged-in user is treated the same.

## Why it's happening

1. **Every new login turns into a therapist.** The `handle_new_therapist` trigger in `001_access_control.sql` makes a `therapist_account` row for every new user and never checks if they're a patient. So patients end up with a therapist record too.
2. **There are no rules for patients.** The RLS policies were only written for therapists. Nothing says a patient can only see their own stuff. Policies also add up in Supabase, so an old "any signed-in user can read" policy would still let patients see everything.
3. **There's an extra password column.** `therapist_account` still has a `password` column. Supabase Auth already keeps passwords safe, so this copy isn't needed and is a security risk.

## Second problem: therapists can't log in

After the role check was added, therapists like bpatel@kent.edu get "This account isn't set up as a therapist". Their accounts were made in Supabase without a `therapist_account` row (the old login never checked, so nobody noticed). Or the row is there but RLS hides it from them.

## What I'm going to change

### 0. Approved therapist email list (new table `therapist_invites`)
- **Put every therapist's email in the list at the top of the SQL file before running it**
- Anyone on the list gets the therapist role, right away if they have an account, or when their account gets made
- New therapist later = just add their email:
  `insert into public.therapist_invites (email) values ('name@kent.edu');`
- Only the admin can see or change the list (RLS on, no policies)

### 0b. Fix current therapists
- `password` and `patient_id` in `therapist_account` are made optional (if those columns exist)
- Every account on the approved list, or that already owns patients, gets a `therapist_account` row
- Patients are skipped

### 1. Remove the old trigger
Delete `handle_new_therapist` and its trigger so new logins don't automatically become therapists. The admin will add the role by hand when making an account.

### 2. Clean up the wrong data
Delete any `therapist_account` rows that belong to patients (anyone who is also in `patient_login`).

### 3. One login = one role
- In `therapist_account` = therapist
- In `patient_login` = patient
- Make `user_id` unique in `patient_login`
- Add a check so the same login can't be put in both tables

### 4. Add helper functions
Small functions to keep the policies easy to read:

| Function | What it does |
|---|---|
| `is_therapist()` | true if the logged-in user is a therapist |
| `is_patient()` | true if the logged-in user is a patient |
| `my_patient_id()` | the patient_id of the logged-in patient |
| `owns_patient(id)` | true if that patient belongs to the logged-in therapist |

### 5. Replace the old policies
Drop all the old policies on these tables first, so no leftover ones let people in:
`therapist_account`, `patient_login`, `patient_profile`, `session`, `therapy`, `comments`

### 6. New policies

| Table | Therapist | Patient |
|---|---|---|
| therapist_account | read and edit their own row | no access |
| patient_login | no access | read their own row |
| patient_profile | add, edit, delete their own patients | read only their own profile |
| session | manage sessions for their own patients | read only their own sessions |
| therapy | read, add, edit, delete | read only (for therapy names) |
| comments | read and add on their own patients | read and add on their own profile |

Everyone can only post comments as themselves and can only delete their own comments.

### 7. Patient sign up with an invite code
- The therapist copies the patient ID from the Patients page and gives it to the patient as their invite code
- `invite_code_valid(code)` lets the sign up form check the code first (just yes/no, no patient info)
- A trigger on new logins links the account to the patient if the code is real and hasn't been used yet

### 8. Drop the password column
Remove `password` from `therapist_account`. Nothing in the app reads it.

## Before running

- [ ] Get the okay from Cody
- [ ] Check in Supabase if the old trigger is there (Database -> Triggers -> `on_auth_user_created`)
- [ ] Check the table and column names match (`therapist_account.user_id`, `patient_login`, `comments`)
- [ ] Look at the current policies (Authentication -> Policies) so we know what's being replaced
- [ ] Make sure there's a test therapist account and a test patient account

The whole script runs as one transaction, so if something fails nothing gets changed.

## After running

- [ ] Run the check at the bottom of the SQL file. It should show no one who is both a therapist and a patient.
- [ ] Sign in as a therapist: can see dashboard, patients, sessions, therapies, comments
- [ ] Sign in as a patient on the patient login: sees only their own dashboard and comments
- [ ] Sign in as a patient on the therapist login: gets rejected
- [ ] Type `/dashboard` while logged in as a patient: gets kicked out

## Adding new users after this

Make the account in Authentication -> Users first and copy the UID.

Therapist:
```sql
insert into public.therapist_account (user_id, username)
values ('<user uid>', 'Therapist name');
```

Patient:
```sql
insert into public.patient_login (user_id, patient_id)
values ('<user uid>', <patient_id>);
```
