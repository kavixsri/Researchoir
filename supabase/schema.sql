-- Run once in the SQL Editor of a fresh Supabase project.
-- Existing table names cause the transaction to abort without replacing data.
begin;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  university text not null default '',
  degree text not null default '',
  department text not null default '',
  academic_year text not null default '',
  bio text not null default '',
  updated_at timestamptz not null default now()
);
create table public.research_interests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  interest_name text not null check (length(btrim(interest_name)) between 1 and 120),
  proficiency_level text not null default 'Beginner'
    check (proficiency_level in ('Beginner','Intermediate','Advanced')),
  created_at timestamptz not null default now()
);
create unique index research_interest_name on public.research_interests
  (user_id, lower(btrim(interest_name)));

create table public.research_papers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (length(btrim(title)) > 0),
  authors text not null default '',
  abstract text not null default '',
  publication_year integer,
  research_domain text not null default '',
  paper_url text check (paper_url is null or paper_url ~* '^https?://'),
  created_at timestamptz not null default now()
);
create index papers_by_user on public.research_papers(user_id, created_at desc);

create table public.saved_researchers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  openalex_id text not null,
  full_name text not null,
  primary_institution text not null default '',
  created_at timestamptz not null default now(),
  unique(user_id, openalex_id)
);

alter table public.profiles enable row level security;
alter table public.research_interests enable row level security;
alter table public.research_papers enable row level security;
alter table public.saved_researchers enable row level security;

create policy own_profile on public.profiles for all to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy own_interests on public.research_interests for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy own_papers on public.research_papers for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy own_shortlist on public.saved_researchers for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.profiles, public.research_interests, public.research_papers,
  public.saved_researchers from public, anon, authenticated;
grant select, insert, update, delete on public.profiles, public.research_interests,
  public.research_papers, public.saved_researchers to authenticated;
commit;
