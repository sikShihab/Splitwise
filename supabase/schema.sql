create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text unique,
  avatar_url text,
  currency text default 'AUD' check (currency in ('AUD', 'USD', 'BDT')),
  theme_preference text default 'system' check (theme_preference in ('light', 'dark', 'system')),
  created_at timestamptz default now()
);

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  emoji text default '*',
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz default now()
);

alter table public.groups add column if not exists description text;
alter table public.groups add column if not exists emoji text default '*';

create table if not exists public.group_members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  unique (group_id, user_id)
);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  description text not null,
  amount numeric(12, 2) not null,
  paid_by uuid not null references public.profiles(id) on delete cascade,
  split_method text not null check (split_method in ('equal', 'exact', 'percentage')),
  category text,
  notes text,
  created_at timestamptz default now()
);

alter table public.expenses add column if not exists notes text;

create table if not exists public.expense_participants (
  id uuid primary key default gen_random_uuid(),
  expense_id uuid not null references public.expenses(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  share_amount numeric(12, 2),
  share_percentage numeric(6, 2),
  unique (expense_id, user_id)
);

create table if not exists public.settlements (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  from_user_id uuid not null references public.profiles(id) on delete cascade,
  to_user_id uuid not null references public.profiles(id) on delete cascade,
  amount numeric(12, 2) not null,
  status text not null default 'pending' check (status in ('pending', 'completed')),
  created_at timestamptz default now()
);

alter table public.settlements add column if not exists group_id uuid references public.groups(id) on delete cascade;
update public.settlements
set group_id = expenses.group_id
from public.expenses
where public.settlements.group_id is null
  and expenses.paid_by = public.settlements.to_user_id;
alter table public.settlements alter column group_id set not null;

create table if not exists public.group_invites (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  email text not null,
  invited_by uuid not null references public.profiles(id) on delete cascade,
  message text,
  accepted_at timestamptz,
  created_at timestamptz default now()
);

create unique index if not exists group_invites_group_email_pending_idx
  on public.group_invites (group_id, lower(email))
  where accepted_at is null;

alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.expenses enable row level security;
alter table public.expense_participants enable row level security;
alter table public.settlements enable row level security;
alter table public.group_invites enable row level security;

insert into storage.buckets (id, name, public)
select 'avatars', 'avatars', true
where not exists (
  select 1 from storage.buckets where id = 'avatars'
);

alter table storage.objects enable row level security;

drop policy if exists "Profiles are viewable by self" on public.profiles;
drop policy if exists "Profiles are editable by self" on public.profiles;
drop policy if exists "Profiles are insertable by self" on public.profiles;
drop policy if exists "Groups visible to members" on public.groups;
drop policy if exists "Groups insertable by creator" on public.groups;
drop policy if exists "Group memberships visible to members" on public.group_members;
drop policy if exists "Group memberships insertable by group creator" on public.group_members;
drop policy if exists "Expenses visible to group members" on public.expenses;
drop policy if exists "Expenses insertable by group members" on public.expenses;
drop policy if exists "Expense participants visible to owners" on public.expense_participants;
drop policy if exists "Expense participants insertable by group members" on public.expense_participants;
drop policy if exists "Settlements visible to involved users" on public.settlements;
drop policy if exists "Settlements insertable by involved users" on public.settlements;
drop policy if exists "Settlements updateable by involved users" on public.settlements;
drop policy if exists "Avatar images are public" on storage.objects;
drop policy if exists "Users can upload their own avatar" on storage.objects;
drop policy if exists "Users can update their own avatar" on storage.objects;
drop policy if exists "Users can delete their own avatar" on storage.objects;
drop policy if exists "Groups visible to invited users" on public.groups;
drop policy if exists "Groups editable by creator" on public.groups;
drop policy if exists "Groups deletable by creator" on public.groups;
drop policy if exists "Group memberships insertable by invite or creator" on public.group_members;
drop policy if exists "Group memberships deletable by self or creator" on public.group_members;
drop policy if exists "Expenses updateable by group members" on public.expenses;
drop policy if exists "Expenses deletable by group members" on public.expenses;
drop policy if exists "Expense participants visible to group members" on public.expense_participants;
drop policy if exists "Expense participants updateable by group members" on public.expense_participants;
drop policy if exists "Expense participants deletable by group members" on public.expense_participants;
drop policy if exists "Settlements visible to group members" on public.settlements;
drop policy if exists "Settlements insertable by group members" on public.settlements;
drop policy if exists "Settlements updateable by group members" on public.settlements;
drop policy if exists "Settlements deletable by group members" on public.settlements;
drop policy if exists "Invites visible to invitees and group members" on public.group_invites;
drop policy if exists "Invites insertable by group members" on public.group_invites;
drop policy if exists "Invites updateable by inviter or invitee" on public.group_invites;
drop policy if exists "Invites deletable by inviter" on public.group_invites;

create policy "Profiles are viewable by self or shared group members" on public.profiles
  for select using (
    auth.uid() = id
    or exists (
      select 1
      from public.group_members self_membership
      join public.group_members profile_membership
        on profile_membership.group_id = self_membership.group_id
      where self_membership.user_id = auth.uid()
        and profile_membership.user_id = profiles.id
    )
  );

create policy "Profiles are editable by self" on public.profiles
  for update using (auth.uid() = id);

create policy "Profiles are insertable by self" on public.profiles
  for insert with check (auth.uid() = id);

create policy "Groups visible to members" on public.groups
  for select using (
    exists (
      select 1 from public.group_members gm
      where gm.group_id = groups.id and gm.user_id = auth.uid()
    )
  );

create policy "Groups visible to invited users" on public.groups
  for select using (
    exists (
      select 1 from public.group_invites gi
      where gi.group_id = groups.id
        and gi.accepted_at is null
        and lower(gi.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    )
  );

create policy "Groups insertable by creator" on public.groups
  for insert with check (created_by = auth.uid());

create policy "Groups editable by creator" on public.groups
  for update using (created_by = auth.uid());

create policy "Groups deletable by creator" on public.groups
  for delete using (created_by = auth.uid());

create policy "Group memberships visible to members" on public.group_members
  for select using (
    user_id = auth.uid()
    or exists (
      select 1 from public.group_members gm
      where gm.group_id = group_members.group_id and gm.user_id = auth.uid()
    )
  );

create policy "Group memberships insertable by invite or creator" on public.group_members
  for insert with check (
    (
      exists (
        select 1 from public.groups g
        where g.id = group_members.group_id and g.created_by = auth.uid()
      )
    )
    or (
      auth.uid() = user_id
      and exists (
        select 1 from public.group_invites gi
        where gi.group_id = group_members.group_id
          and gi.accepted_at is null
          and lower(gi.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      )
    )
  );

create policy "Group memberships deletable by self or creator" on public.group_members
  for delete using (
    user_id = auth.uid()
    or exists (
      select 1 from public.groups g
      where g.id = group_members.group_id and g.created_by = auth.uid()
    )
  );

create policy "Expenses visible to group members" on public.expenses
  for select using (
    exists (
      select 1 from public.group_members gm
      where gm.group_id = expenses.group_id and gm.user_id = auth.uid()
    )
  );

create policy "Expenses insertable by group members" on public.expenses
  for insert with check (
    exists (
      select 1 from public.group_members gm
      where gm.group_id = expenses.group_id and gm.user_id = auth.uid()
    )
  );

create policy "Expenses updateable by group members" on public.expenses
  for update using (
    exists (
      select 1 from public.group_members gm
      where gm.group_id = expenses.group_id and gm.user_id = auth.uid()
    )
  );

create policy "Expenses deletable by group members" on public.expenses
  for delete using (
    exists (
      select 1 from public.group_members gm
      where gm.group_id = expenses.group_id and gm.user_id = auth.uid()
    )
  );

create policy "Expense participants visible to group members" on public.expense_participants
  for select using (
    exists (
      select 1
      from public.expenses e
      join public.group_members gm on gm.group_id = e.group_id
      where e.id = expense_participants.expense_id and gm.user_id = auth.uid()
    )
  );

create policy "Expense participants insertable by group members" on public.expense_participants
  for insert with check (
    exists (
      select 1
      from public.expenses e
      join public.group_members gm on gm.group_id = e.group_id
      where e.id = expense_participants.expense_id and gm.user_id = auth.uid()
    )
  );

create policy "Expense participants updateable by group members" on public.expense_participants
  for update using (
    exists (
      select 1
      from public.expenses e
      join public.group_members gm on gm.group_id = e.group_id
      where e.id = expense_participants.expense_id and gm.user_id = auth.uid()
    )
  );

create policy "Expense participants deletable by group members" on public.expense_participants
  for delete using (
    exists (
      select 1
      from public.expenses e
      join public.group_members gm on gm.group_id = e.group_id
      where e.id = expense_participants.expense_id and gm.user_id = auth.uid()
    )
  );

create policy "Settlements visible to group members" on public.settlements
  for select using (
    exists (
      select 1 from public.group_members gm
      where gm.group_id = settlements.group_id and gm.user_id = auth.uid()
    )
  );

create policy "Settlements insertable by group members" on public.settlements
  for insert with check (
    exists (
      select 1 from public.group_members gm
      where gm.group_id = settlements.group_id and gm.user_id = auth.uid()
    )
  );

create policy "Settlements updateable by group members" on public.settlements
  for update using (
    exists (
      select 1 from public.group_members gm
      where gm.group_id = settlements.group_id and gm.user_id = auth.uid()
    )
  );

create policy "Settlements deletable by group members" on public.settlements
  for delete using (
    exists (
      select 1 from public.group_members gm
      where gm.group_id = settlements.group_id and gm.user_id = auth.uid()
    )
  );

create policy "Invites visible to invitees and group members" on public.group_invites
  for select using (
    lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    or invited_by = auth.uid()
    or exists (
      select 1 from public.group_members gm
      where gm.group_id = group_invites.group_id and gm.user_id = auth.uid()
    )
  );

create policy "Invites insertable by group members" on public.group_invites
  for insert with check (
    invited_by = auth.uid()
    and exists (
      select 1 from public.group_members gm
      where gm.group_id = group_invites.group_id and gm.user_id = auth.uid()
    )
  );

create policy "Invites updateable by inviter or invitee" on public.group_invites
  for update using (
    invited_by = auth.uid()
    or lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );

create policy "Invites deletable by inviter" on public.group_invites
  for delete using (invited_by = auth.uid());

create policy "Avatar images are public" on storage.objects
  for select using (bucket_id = 'avatars');

create policy "Users can upload their own avatar" on storage.objects
  for insert with check (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users can update their own avatar" on storage.objects
  for update using (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users can delete their own avatar" on storage.objects
  for delete using (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'groups'
  ) then
    execute 'alter publication supabase_realtime add table public.groups';
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'group_members'
  ) then
    execute 'alter publication supabase_realtime add table public.group_members';
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'expenses'
  ) then
    execute 'alter publication supabase_realtime add table public.expenses';
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'expense_participants'
  ) then
    execute 'alter publication supabase_realtime add table public.expense_participants';
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'settlements'
  ) then
    execute 'alter publication supabase_realtime add table public.settlements';
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'group_invites'
  ) then
    execute 'alter publication supabase_realtime add table public.group_invites';
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'profiles'
  ) then
    execute 'alter publication supabase_realtime add table public.profiles';
  end if;
end $$;

alter table public.profiles add column if not exists country_code text default 'GLOBAL'
  check (country_code in ('AU', 'BD', 'CA', 'EU', 'GB', 'GLOBAL', 'IN', 'SG', 'US'));

create table if not exists public.saved_people (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  email text,
  country_code text default 'GLOBAL'
    check (country_code in ('AU', 'BD', 'CA', 'EU', 'GB', 'GLOBAL', 'IN', 'SG', 'US')),
  group_ids uuid[] default '{}',
  created_at timestamptz default now()
);

alter table public.saved_people enable row level security;

drop policy if exists "Saved people visible by owner" on public.saved_people;
drop policy if exists "Saved people editable by owner" on public.saved_people;
drop policy if exists "Saved people insertable by owner" on public.saved_people;
drop policy if exists "Saved people deletable by owner" on public.saved_people;

create policy "Saved people visible by owner" on public.saved_people
  for select using (owner_id = auth.uid());

create policy "Saved people insertable by owner" on public.saved_people
  for insert with check (owner_id = auth.uid());

create policy "Saved people editable by owner" on public.saved_people
  for update using (owner_id = auth.uid());

create policy "Saved people deletable by owner" on public.saved_people
  for delete using (owner_id = auth.uid());

do $$
begin
  if exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'saved_people'
  ) then
    null;
  else
    execute 'alter publication supabase_realtime add table public.saved_people';
  end if;
end $$;

