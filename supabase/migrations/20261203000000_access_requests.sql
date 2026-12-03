-- Access request portal: user roles, access requests, and the reply thread.
-- Run this once in Supabase > SQL Editor (or with `supabase db push`).
--
-- Tracks (from the course slide):
--   report_access       1 Report user submits  -> 2 Line manager approves         -> 3 Operations sets up access
--   report_maintenance  1 Analyst requests     -> 2 Operations grants and logs it  -> 3 Analyst verifies access
--
-- Status flow:
--   submitted -> needs_info -> submitted          (admin asks a question, requester replies)
--   submitted | needs_info -> approved            (admin: step 2)
--   approved -> completed                         (report_access: admin marks access set up;
--                                                  report_maintenance: requester confirms it works)
--   submitted | needs_info | approved -> rejected (admin)
--   submitted | needs_info -> cancelled           (requester)
-- Provisioning itself happens in a separate system; this only records requests and decisions.

-- ---------------------------------------------------------------- types
create type public.user_role as enum ('regular', 'admin');
create type public.request_track as enum ('report_access', 'report_maintenance');
create type public.request_status as enum (
  'submitted', 'needs_info', 'approved', 'completed', 'rejected', 'cancelled'
);

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  full_name  text,
  role       public.user_role not null default 'regular',
  created_at timestamptz not null default now()
);

-- Every new sign-up gets a 'regular' profile.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Accounts created before this migration.
insert into public.profiles (id, email)
select id, coalesce(email, '') from auth.users
on conflict (id) do nothing;

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

-- ---------------------------------------------------------------- requests
create table public.access_requests (
  id             bigint generated always as identity primary key,
  requester_id   uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  track          public.request_track not null,
  resource_type  text not null,
  resource_name  text not null check (char_length(resource_name) between 1 and 200),
  access_level   text not null,
  justification  text not null check (char_length(justification) between 1 and 4000),
  needed_by      date,
  status         public.request_status not null default 'submitted',
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  -- Report access is for viewing reports; maintenance is for roles, schemas and tables.
  constraint track_fields_match check (
    (track = 'report_access' and resource_type = 'report' and access_level = 'view')
    or (track = 'report_maintenance'
        and resource_type in ('role', 'schema', 'table')
        and access_level in ('read_only', 'maintain'))
  )
);

create index access_requests_requester_idx on public.access_requests (requester_id, created_at desc);
create index access_requests_status_idx on public.access_requests (status, created_at desc);

-- ---------------------------------------------------------------- thread
-- Replies and an automatic log of every status change.
create table public.request_messages (
  id          bigint generated always as identity primary key,
  request_id  bigint not null references public.access_requests (id) on delete cascade,
  author_id   uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  kind        text not null default 'comment' check (kind in ('comment', 'status_change')),
  body        text check (body is null or char_length(body) between 1 and 4000),
  from_status public.request_status,
  to_status   public.request_status,
  created_at  timestamptz not null default now(),
  constraint comment_has_body check (kind <> 'comment' or body is not null),
  constraint status_change_has_status check (kind <> 'status_change' or to_status is not null)
);

create index request_messages_request_idx on public.request_messages (request_id, created_at);

-- Log the initial submission.
create function public.log_request_submitted()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.request_messages (request_id, author_id, kind, to_status)
  values (new.id, new.requester_id, 'status_change', new.status);
  return new;
end;
$$;

create trigger access_requests_log_submitted
  after insert on public.access_requests
  for each row execute function public.log_request_submitted();

-- When the requester answers an admin's question, put the request back in the queue.
create function public.reopen_on_requester_reply()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.access_requests;
begin
  if new.kind <> 'comment' then
    return new;
  end if;

  select * into r from public.access_requests where id = new.request_id;
  if r.status = 'needs_info' and r.requester_id = new.author_id then
    update public.access_requests
       set status = 'submitted', updated_at = now()
     where id = r.id;
    insert into public.request_messages (request_id, author_id, kind, from_status, to_status)
    values (r.id, new.author_id, 'status_change', 'needs_info', 'submitted');
  else
    update public.access_requests set updated_at = now() where id = r.id;
  end if;
  return new;
end;
$$;

create trigger request_messages_reopen
  after insert on public.request_messages
  for each row execute function public.reopen_on_requester_reply();

-- ---------------------------------------------------------------- status changes
-- The only way to change a request's status. Checks who is acting and which
-- move is allowed, then records it (with an optional note) in the thread.
create function public.change_request_status(
  p_request_id bigint,
  p_action     text,
  p_note       text default null
)
returns public.request_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  r        public.access_requests;
  v_admin  boolean := public.is_admin();
  v_owner  boolean;
  v_next   public.request_status;
  v_note   text := nullif(btrim(coalesce(p_note, '')), '');
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;

  select * into r from public.access_requests where id = p_request_id for update;
  if not found then
    raise exception 'Request not found' using errcode = 'P0002';
  end if;
  v_owner := r.requester_id = auth.uid();

  if not (v_admin or v_owner) then
    raise exception 'Request not found' using errcode = 'P0002';
  end if;

  v_next := case
    when p_action = 'approve' and v_admin
         and r.status in ('submitted', 'needs_info') then 'approved'
    when p_action = 'request_info' and v_admin
         and r.status = 'submitted' then 'needs_info'
    when p_action = 'reject' and v_admin
         and r.status in ('submitted', 'needs_info', 'approved') then 'rejected'
    when p_action = 'complete' and v_admin
         and r.track = 'report_access' and r.status = 'approved' then 'completed'
    when p_action = 'confirm' and v_owner
         and r.track = 'report_maintenance' and r.status = 'approved' then 'completed'
    when p_action = 'cancel' and v_owner
         and r.status in ('submitted', 'needs_info') then 'cancelled'
    else null
  end;

  if v_next is null then
    raise exception 'You can''t % this request while it is %', replace(p_action, '_', ' '), replace(r.status::text, '_', ' ')
      using errcode = '42501';
  end if;

  if p_action in ('request_info', 'reject') and v_note is null then
    raise exception 'Add a note explaining why' using errcode = '22023';
  end if;

  update public.access_requests
     set status = v_next, updated_at = now()
   where id = r.id;

  insert into public.request_messages (request_id, author_id, kind, body, from_status, to_status)
  values (r.id, auth.uid(), 'status_change', v_note, r.status, v_next);

  return v_next;
end;
$$;

-- ---------------------------------------------------------------- row level security
alter table public.profiles enable row level security;
alter table public.access_requests enable row level security;
alter table public.request_messages enable row level security;

create policy "Users see their own profile; admins see all"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

create policy "Users see who wrote in threads they can see"
  on public.profiles for select to authenticated
  using (exists (select 1 from public.request_messages m where m.author_id = profiles.id));

create policy "Requesters see their own requests; admins see all"
  on public.access_requests for select to authenticated
  using (requester_id = (select auth.uid()) or (select public.is_admin()));

create policy "Users submit requests for themselves"
  on public.access_requests for insert to authenticated
  with check (requester_id = (select auth.uid()) and status = 'submitted');

create policy "Messages are visible with their request"
  on public.request_messages for select to authenticated
  using (exists (select 1 from public.access_requests r where r.id = request_id));

create policy "Requester or admin can reply to an open request"
  on public.request_messages for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and kind = 'comment'
    and exists (
      select 1 from public.access_requests r
       where r.id = request_id
         and r.status in ('submitted', 'needs_info', 'approved')
    )
  );

-- No update/delete policies: status only changes through change_request_status(),
-- and roles are changed by a project owner in the SQL editor (see README).

-- ---------------------------------------------------------------- privileges
revoke all on public.profiles, public.access_requests, public.request_messages from anon;
grant select on public.profiles to authenticated;
grant select, insert on public.access_requests, public.request_messages to authenticated;

revoke execute on function public.change_request_status(bigint, text, text) from public, anon;
grant execute on function public.change_request_status(bigint, text, text) to authenticated;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.log_request_submitted() from public, anon, authenticated;
revoke execute on function public.reopen_on_requester_reply() from public, anon, authenticated;
