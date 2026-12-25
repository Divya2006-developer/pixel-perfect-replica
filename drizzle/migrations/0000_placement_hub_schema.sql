
-- ============ roles ============
create type public.app_role as enum ('admin', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read own roles" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

insert into public.user_roles (user_id, role)
values ('d0637b73-a256-431d-b69c-15e24840c4bb', 'admin') on conflict do nothing;

-- ============ content ============
create table public.modules (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null default '',
  icon text not null default 'BookOpen',
  sort_order int not null default 0
);
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.modules(id) on delete cascade,
  slug text not null unique,
  title text not null,
  description text not null default '',
  sort_order int not null default 0
);
create index categories_module_idx on public.categories (module_id, sort_order);
create table public.topics (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete cascade,
  slug text not null unique,
  title text not null,
  summary text not null default '',
  sources jsonb not null default '[]'::jsonb,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index topics_category_idx on public.topics (category_id, sort_order);
create table public.concepts (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics(id) on delete cascade,
  kind text not null default 'explanation',
  title text not null default '',
  body text not null default '',
  sort_order int not null default 0
);
create index concepts_topic_idx on public.concepts (topic_id, sort_order);
create table public.solved_examples (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics(id) on delete cascade,
  difficulty text not null default 'easy' check (difficulty in ('easy','medium','hard')),
  question text not null,
  solution text not null,
  origin text not null default 'authored',
  sort_order int not null default 0
);
create index solved_examples_topic_idx on public.solved_examples (topic_id, sort_order);
create table public.practice_questions (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics(id) on delete cascade,
  difficulty text not null default 'easy' check (difficulty in ('easy','medium','hard')),
  question text not null,
  options jsonb not null,
  correct_index int not null,
  explanation text not null default '',
  source text not null default '',
  origin text not null default 'authored',
  verified boolean not null default true,
  quiz_eligible boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index practice_questions_topic_idx on public.practice_questions (topic_id, difficulty, sort_order);
create table public.interview_questions (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics(id) on delete cascade,
  difficulty text not null default 'easy' check (difficulty in ('easy','medium','hard')),
  kind text not null default 'concept',
  question text not null,
  answer text not null,
  sort_order int not null default 0
);
create index interview_questions_topic_idx on public.interview_questions (topic_id, sort_order);
create table public.coding_problems (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  category text not null,
  title text not null,
  difficulty text not null default 'basic' check (difficulty in ('basic','easy','medium')),
  description text not null,
  input_format text not null default '',
  output_format text not null default '',
  constraints text not null default '',
  explanation text not null default '',
  time_complexity text not null default '',
  space_complexity text not null default '',
  starter_code jsonb not null default '{}'::jsonb,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create table public.coding_tests (
  id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.coding_problems(id) on delete cascade,
  input text not null default '',
  expected_output text not null,
  is_sample boolean not null default false,
  sort_order int not null default 0
);
create index coding_tests_problem_idx on public.coding_tests (problem_id, sort_order);

grant select, insert, update, delete on
  public.modules, public.categories, public.topics, public.concepts, public.solved_examples,
  public.practice_questions, public.interview_questions, public.coding_problems, public.coding_tests
  to authenticated;
grant all on
  public.modules, public.categories, public.topics, public.concepts, public.solved_examples,
  public.practice_questions, public.interview_questions, public.coding_problems, public.coding_tests
  to service_role;

do $$
declare t text;
begin
  foreach t in array array['modules','categories','topics','concepts','solved_examples','practice_questions','interview_questions','coding_problems']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "Signed-in users read %s" on public.%I for select to authenticated using (true)', t, t);
    execute format('create policy "Admins insert %s" on public.%I for insert to authenticated with check ((select public.has_role((select auth.uid()), ''admin'')))', t, t);
    execute format('create policy "Admins update %s" on public.%I for update to authenticated using ((select public.has_role((select auth.uid()), ''admin''))) with check ((select public.has_role((select auth.uid()), ''admin'')))', t, t);
    execute format('create policy "Admins delete %s" on public.%I for delete to authenticated using ((select public.has_role((select auth.uid()), ''admin'')))', t, t);
  end loop;
end $$;

alter table public.coding_tests enable row level security;
create policy "Read sample tests, admins read all" on public.coding_tests for select to authenticated
  using (is_sample or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins insert coding_tests" on public.coding_tests for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update coding_tests" on public.coding_tests for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete coding_tests" on public.coding_tests for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

-- ============ personal data ============
create table public.user_settings (
  user_id uuid primary key,
  display_name text,
  quiz_minutes int not null default 20,
  quiz_question_count int not null default 20,
  daily_goal_minutes int not null default 60,
  updated_at timestamptz not null default now()
);
create table public.topic_progress (
  user_id uuid not null,
  topic_id uuid not null references public.topics(id) on delete cascade,
  completed boolean not null default false,
  completed_at timestamptz,
  last_studied_at timestamptz not null default now(),
  primary key (user_id, topic_id)
);
create index topic_progress_topic_idx on public.topic_progress (topic_id);
create index topic_progress_recent_idx on public.topic_progress (user_id, last_studied_at desc);
create table public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  day date not null,
  activity text not null default 'topic',
  topic_id uuid references public.topics(id) on delete cascade,
  seconds int not null default 0,
  unique nulls not distinct (user_id, day, activity, topic_id)
);
create index study_sessions_topic_idx on public.study_sessions (topic_id);
create table public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  track text not null check (track in ('aptitude','technical','ai')),
  mode text not null default 'daily' check (mode in ('daily','practice')),
  quiz_date date not null,
  duration_seconds int not null,
  question_ids uuid[] not null,
  answers jsonb not null default '{}'::jsonb,
  time_spent jsonb not null default '{}'::jsonb,
  status text not null default 'in_progress' check (status in ('in_progress','submitted')),
  total int not null default 0,
  correct int not null default 0,
  incorrect int not null default 0,
  unanswered int not null default 0,
  time_taken_seconds int not null default 0,
  auto_submitted boolean not null default false,
  started_at timestamptz not null default now(),
  submitted_at timestamptz
);
create unique index quiz_attempts_daily_uq on public.quiz_attempts (user_id, track, quiz_date) where mode = 'daily';
create index quiz_attempts_user_idx on public.quiz_attempts (user_id, started_at desc);
create table public.question_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  question_id uuid not null references public.practice_questions(id) on delete cascade,
  topic_id uuid not null references public.topics(id) on delete cascade,
  selected_index int,
  is_correct boolean not null,
  seconds int not null default 0,
  context text not null default 'practice' check (context in ('practice','quiz')),
  quiz_attempt_id uuid references public.quiz_attempts(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index question_attempts_user_idx on public.question_attempts (user_id, created_at desc);
create index question_attempts_user_topic_idx on public.question_attempts (user_id, topic_id);
create index question_attempts_user_question_idx on public.question_attempts (user_id, question_id);
create index question_attempts_question_idx on public.question_attempts (question_id);
create index question_attempts_topic_idx on public.question_attempts (topic_id);
create index question_attempts_quiz_idx on public.question_attempts (quiz_attempt_id);
create table public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  item_type text not null check (item_type in ('topic','question','solved_example','interview_question','coding_problem')),
  item_id uuid not null,
  created_at timestamptz not null default now(),
  unique (user_id, item_type, item_id)
);
create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  topic_id uuid references public.topics(id) on delete set null,
  title text not null default '',
  body text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index notes_user_idx on public.notes (user_id, updated_at desc);
create index notes_topic_idx on public.notes (topic_id);
create table public.code_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  problem_id uuid not null references public.coding_problems(id) on delete cascade,
  language text not null check (language in ('python','java','cpp')),
  code text not null,
  status text not null,
  passed int not null default 0,
  total int not null default 0,
  created_at timestamptz not null default now()
);
create index code_submissions_user_idx on public.code_submissions (user_id, created_at desc);
create index code_submissions_problem_idx on public.code_submissions (problem_id);
create table public.user_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  title text not null,
  description text not null default '',
  objectives text not null default '',
  tech_stack text not null default '',
  dataset_links text not null default '',
  paper_references text not null default '',
  implementation_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index user_projects_user_idx on public.user_projects (user_id, updated_at desc);
create table public.project_tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.user_projects(id) on delete cascade,
  user_id uuid not null,
  title text not null,
  is_milestone boolean not null default false,
  done boolean not null default false,
  due_date date,
  created_at timestamptz not null default now()
);
create index project_tasks_project_idx on public.project_tasks (project_id, created_at);
create index project_tasks_user_idx on public.project_tasks (user_id);
create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  title text not null,
  due_date date,
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create index goals_user_idx on public.goals (user_id, due_date);
create table public.checklist_items (
  user_id uuid not null,
  list_key text not null,
  item_key text not null,
  done_at timestamptz not null default now(),
  primary key (user_id, list_key, item_key)
);
create table public.hr_answers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  topic_id uuid not null references public.topics(id) on delete cascade,
  answer text not null,
  seconds int not null default 0,
  created_at timestamptz not null default now()
);
create index hr_answers_user_idx on public.hr_answers (user_id, created_at desc);
create index hr_answers_topic_idx on public.hr_answers (topic_id);

do $$
declare t text;
begin
  foreach t in array array['user_settings','topic_progress','study_sessions','quiz_attempts','question_attempts','bookmarks','notes','code_submissions','user_projects','project_tasks','goals','checklist_items','hr_answers']
  loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "Owner manages own %s" on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t, t);
  end loop;
end $$;

-- ============ views & functions (all run as the caller, RLS applies) ============
create view public.topic_overview with (security_invoker = true) as
select t.id, t.slug, t.title, t.summary, t.sort_order, t.sources,
  c.id as category_id, c.slug as category_slug, c.title as category_title, c.sort_order as category_sort,
  m.id as module_id, m.slug as module_slug, m.title as module_title, m.sort_order as module_sort,
  (select count(*) from public.concepts x where x.topic_id = t.id)::int as concept_count,
  (select count(*) from public.solved_examples x where x.topic_id = t.id)::int as example_count,
  (select count(*) from public.practice_questions x where x.topic_id = t.id)::int as question_count,
  (select count(*) from public.interview_questions x where x.topic_id = t.id)::int as interview_count
from public.topics t
join public.categories c on c.id = t.category_id
join public.modules m on m.id = c.module_id;
grant select on public.topic_overview to authenticated;
grant all on public.topic_overview to service_role;

create or replace function public.start_quiz(_track text, _mode text, _count int, _minutes int, _day date)
returns uuid language plpgsql security invoker set search_path = public as $$
declare
  _uid uuid := auth.uid();
  _id uuid;
  _ids uuid[];
  _n int := greatest(5, least(coalesce(_count, 20), 50));
  _mins int := greatest(1, least(coalesce(_minutes, 20), 180));
begin
  if _uid is null then raise exception 'Not signed in'; end if;
  if _track not in ('aptitude','technical','ai') then raise exception 'Unknown quiz track'; end if;
  if _mode = 'daily' then
    select id into _id from quiz_attempts where user_id = _uid and track = _track and quiz_date = _day and mode = 'daily';
    if _id is not null then return _id; end if;
  end if;
  -- Spread questions across categories; prefer questions this user has seen least, then random.
  select array_agg(id) into _ids from (
    select id from (
      select pq.id,
        row_number() over (
          partition by c.id
          order by (select count(*) from question_attempts qa where qa.user_id = _uid and qa.question_id = pq.id), random()
        ) as rn
      from practice_questions pq
      join topics t on t.id = pq.topic_id
      join categories c on c.id = t.category_id
      join modules m on m.id = c.module_id
      where pq.quiz_eligible and m.slug = _track
    ) ranked
    order by rn, random()
    limit _n
  ) picked;
  if _ids is null or array_length(_ids, 1) = 0 then raise exception 'No questions available for this quiz yet'; end if;
  insert into quiz_attempts (user_id, track, mode, quiz_date, duration_seconds, question_ids, total)
  values (_uid, _track, case when _mode = 'daily' then 'daily' else 'practice' end, _day, _mins * 60, _ids, array_length(_ids, 1))
  returning id into _id;
  return _id;
end $$;

create or replace function public.submit_quiz(_attempt uuid, _answers jsonb, _times jsonb, _time_taken int, _auto boolean)
returns void language plpgsql security invoker set search_path = public as $$
declare
  _uid uuid := auth.uid();
  _a quiz_attempts%rowtype;
  _correct int; _incorrect int; _unanswered int;
begin
  select * into _a from quiz_attempts where id = _attempt and user_id = _uid for update;
  if not found then raise exception 'Quiz not found'; end if;
  if _a.status = 'submitted' then return; end if;
  insert into question_attempts (user_id, question_id, topic_id, selected_index, is_correct, seconds, context, quiz_attempt_id)
  select _uid, pq.id, pq.topic_id,
    (_answers ->> pq.id::text)::int,
    coalesce((_answers ->> pq.id::text)::int = pq.correct_index, false),
    coalesce((_times ->> pq.id::text)::int, 0),
    'quiz', _attempt
  from practice_questions pq where pq.id = any(_a.question_ids);
  select count(*) filter (where is_correct),
         count(*) filter (where not is_correct and selected_index is not null),
         count(*) filter (where selected_index is null)
    into _correct, _incorrect, _unanswered
  from question_attempts where quiz_attempt_id = _attempt;
  update quiz_attempts set status = 'submitted', submitted_at = now(), answers = coalesce(_answers, '{}'::jsonb),
    time_spent = coalesce(_times, '{}'::jsonb), correct = _correct, incorrect = _incorrect, unanswered = _unanswered,
    total = _correct + _incorrect + _unanswered,
    time_taken_seconds = greatest(0, least(coalesce(_time_taken, 0), _a.duration_seconds)),
    auto_submitted = coalesce(_auto, false)
  where id = _attempt;
  insert into study_sessions (user_id, day, activity, topic_id, seconds)
  values (_uid, _a.quiz_date, 'quiz', null, greatest(0, least(coalesce(_time_taken, 0), _a.duration_seconds)))
  on conflict (user_id, day, activity, topic_id) do update set seconds = study_sessions.seconds + excluded.seconds;
end $$;

create or replace function public.add_study_time(_topic uuid, _activity text, _seconds int, _day date)
returns void language plpgsql security invoker set search_path = public as $$
declare _uid uuid := auth.uid();
begin
  if _uid is null or _seconds is null or _seconds <= 0 then return; end if;
  insert into study_sessions (user_id, day, activity, topic_id, seconds)
  values (_uid, _day, coalesce(_activity, 'topic'), _topic, least(_seconds, 3600))
  on conflict (user_id, day, activity, topic_id) do update set seconds = study_sessions.seconds + excluded.seconds;
  if _topic is not null then
    insert into topic_progress (user_id, topic_id, last_studied_at) values (_uid, _topic, now())
    on conflict (user_id, topic_id) do update set last_studied_at = now();
  end if;
end $$;

create or replace function public.get_topic_stats()
returns table (topic_id uuid, attempted int, correct int, last7_attempted int, last7_correct int, prev7_attempted int, prev7_correct int, last_attempt_at timestamptz)
language sql stable security invoker set search_path = public as $$
  select qa.topic_id,
    count(*)::int,
    count(*) filter (where qa.is_correct)::int,
    count(*) filter (where qa.created_at >= now() - interval '7 days')::int,
    count(*) filter (where qa.is_correct and qa.created_at >= now() - interval '7 days')::int,
    count(*) filter (where qa.created_at < now() - interval '7 days' and qa.created_at >= now() - interval '14 days')::int,
    count(*) filter (where qa.is_correct and qa.created_at < now() - interval '7 days' and qa.created_at >= now() - interval '14 days')::int,
    max(qa.created_at)
  from question_attempts qa
  where qa.user_id = (select auth.uid())
  group by qa.topic_id
$$;

create or replace function public.get_daily_activity(_days int, _tz text)
returns table (day date, attempted int, correct int, study_seconds int, coding_solved int)
language sql stable security invoker set search_path = public as $$
  with q as (
    select (created_at at time zone _tz)::date as d, count(*)::int as attempted, count(*) filter (where is_correct)::int as correct
    from question_attempts where user_id = (select auth.uid()) and created_at >= now() - make_interval(days => _days + 1)
    group by 1
  ), s as (
    select day as d, sum(seconds)::int as secs from study_sessions
    where user_id = (select auth.uid()) and day >= (now() at time zone _tz)::date - _days
    group by 1
  ), c as (
    select (created_at at time zone _tz)::date as d, count(distinct problem_id)::int as solved
    from code_submissions where user_id = (select auth.uid()) and status = 'accepted' and created_at >= now() - make_interval(days => _days + 1)
    group by 1
  )
  select coalesce(q.d, s.d, c.d), coalesce(q.attempted, 0), coalesce(q.correct, 0), coalesce(s.secs, 0), coalesce(c.solved, 0)
  from q full join s on s.d = q.d full join c on c.d = coalesce(q.d, s.d)
  order by 1
$$;

create or replace function public.search_content(_q text)
returns table (kind text, id uuid, slug text, title text, subtitle text)
language sql stable security invoker set search_path = public as $$
  with p as (select '%' || replace(replace(trim(_q), '%', ''), '_', '') || '%' as pat)
  (select 'topic', t.id, t.slug, t.title, t.module_title || ' · ' || t.category_title
     from topic_overview t, p where t.title ilike p.pat or t.summary ilike p.pat order by t.title limit 15)
  union all
  (select 'coding', cp.id, cp.slug, cp.title, 'Coding · ' || cp.category
     from coding_problems cp, p where cp.title ilike p.pat or cp.category ilike p.pat order by cp.title limit 10)
  union all
  (select 'interview', iq.id, t.slug, iq.question, t.title
     from interview_questions iq join topics t on t.id = iq.topic_id, p where iq.question ilike p.pat limit 10)
  union all
  (select 'concept', cn.id, t.slug, cn.title, t.title
     from concepts cn join topics t on t.id = cn.topic_id, p where cn.title ilike p.pat and cn.title <> '' limit 10)
  union all
  (select 'question', pq.id, t.slug, left(pq.question, 140), t.title
     from practice_questions pq join topics t on t.id = pq.topic_id, p where pq.question ilike p.pat limit 10)
$$;

revoke execute on function public.start_quiz(text, text, int, int, date) from public, anon;
revoke execute on function public.submit_quiz(uuid, jsonb, jsonb, int, boolean) from public, anon;
revoke execute on function public.add_study_time(uuid, text, int, date) from public, anon;
revoke execute on function public.get_topic_stats() from public, anon;
revoke execute on function public.get_daily_activity(int, text) from public, anon;
revoke execute on function public.search_content(text) from public, anon;
grant execute on function public.start_quiz(text, text, int, int, date) to authenticated;
grant execute on function public.submit_quiz(uuid, jsonb, jsonb, int, boolean) to authenticated;
grant execute on function public.add_study_time(uuid, text, int, date) to authenticated;
grant execute on function public.get_topic_stats() to authenticated;
grant execute on function public.get_daily_activity(int, text) to authenticated;
grant execute on function public.search_content(text) to authenticated;
