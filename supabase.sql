-- 1) V Supabase SQL Editoru spusť celý tento soubor.
create table if not exists public.questions (
  id bigint generated always as identity primary key,
  question_date date not null unique,
  question text not null check (char_length(question) between 1 and 300),
  created_at timestamptz not null default now()
);
create table if not exists public.answers (
  id bigint generated always as identity primary key,
  question_id bigint not null references public.questions(id) on delete cascade,
  participant_id uuid not null,
  nickname text not null check (char_length(nickname) between 1 and 32),
  answer text not null check (char_length(answer) between 1 and 1200),
  created_at timestamptz not null default now(),
  unique(question_id, participant_id)
);
alter table public.questions enable row level security;
alter table public.answers enable row level security;
-- Veřejnost nemá přímý přístup k tabulkám; data poskytují níže uvedené funkce.
revoke all on public.questions, public.answers from anon, authenticated;
grant select, insert on public.questions to authenticated;
-- DŮLEŽITÉ: nahraď UUID níže ID svého admin uživatele ze Supabase Authentication.
create policy "only admin manages questions" on public.questions
for all to authenticated
using (auth.uid() = 'PASTE_ADMIN_USER_UUID_HERE'::uuid)
with check (auth.uid() = 'PASTE_ADMIN_USER_UUID_HERE'::uuid);

create or replace function public.get_current_question()
returns table(id bigint, question_date date, question text)
language sql security definer set search_path = public
as $$ select q.id,q.question_date,q.question from questions q
where q.question_date = (now() at time zone 'Europe/Prague')::date limit 1; $$;

create or replace function public.submit_daily_answer(
 p_question_id bigint,p_participant_id uuid,p_nickname text,p_answer text
) returns void language plpgsql security definer set search_path = public
as $$
begin
 if p_nickname is null or char_length(trim(p_nickname)) not between 1 and 32 then raise exception 'Neplatná přezdívka'; end if;
 if p_answer is null or char_length(trim(p_answer)) not between 1 and 1200 then raise exception 'Neplatná odpověď'; end if;
 if not exists(select 1 from questions where id=p_question_id and question_date=(now() at time zone 'Europe/Prague')::date) then raise exception 'Otázka už není aktivní'; end if;
 insert into answers(question_id,participant_id,nickname,answer)
 values(p_question_id,p_participant_id,trim(p_nickname),trim(p_answer));
end; $$;

create or replace function public.my_answer_status(p_question_id bigint,p_participant_id uuid)
returns table(answers jsonb) language plpgsql security definer set search_path = public
as $$
begin
 if not exists(select 1 from answers where question_id=p_question_id and participant_id=p_participant_id) then
   raise exception 'Nejdřív odešli vlastní odpověď.';
 end if;
 return query select coalesce(jsonb_agg(jsonb_build_object('nickname',a.nickname,'answer',a.answer) order by a.created_at), '[]'::jsonb)
 from answers a where a.question_id=p_question_id;
end; $$;

create or replace function public.get_question_archive()
returns table(question_date date,question text,answer_count bigint,answers jsonb)
language sql security definer set search_path = public
as $$ select q.question_date,q.question,count(a.id),
 coalesce(jsonb_agg(jsonb_build_object('nickname',a.nickname,'answer',a.answer) order by a.created_at)
   filter (where a.id is not null),'[]'::jsonb)
 from questions q left join answers a on a.question_id=q.id
 where q.question_date < (now() at time zone 'Europe/Prague')::date
 group by q.id order by q.question_date desc; $$;

revoke all on function public.get_current_question() from public;
revoke all on function public.submit_daily_answer(bigint,uuid,text,text) from public;
revoke all on function public.my_answer_status(bigint,uuid) from public;
revoke all on function public.get_question_archive() from public;
grant execute on function public.get_current_question() to anon,authenticated;
grant execute on function public.submit_daily_answer(bigint,uuid,text,text) to anon,authenticated;
grant execute on function public.my_answer_status(bigint,uuid) to anon,authenticated;
grant execute on function public.get_question_archive() to anon,authenticated;

-- Po vytvoření admin účtu vlož jeho UUID do výše uvedené policy.
-- Registraci nových uživatelů vypni v Authentication > Settings.
