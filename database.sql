
-- Run this in Supabase SQL Editor.
create extension if not exists pgcrypto;
create table if not exists public.members (
 id uuid primary key default gen_random_uuid(),
 serial integer not null unique,
 name text not null,
 created_at timestamptz not null default now()
);
create table if not exists public.transactions (
 id uuid primary key default gen_random_uuid(),
 type text not null check (type in ('payment','expense')),
 member_id uuid references public.members(id) on delete set null,
 amount numeric(12,2) not null check (amount > 0),
 description text,
 created_at timestamptz not null default now(),
 constraint payment_requires_member check (type <> 'payment' or member_id is not null)
);
alter table public.members enable row level security;
alter table public.transactions enable row level security;
create policy "Anyone can view members" on public.members for select using (true);
create policy "Anyone can view transactions" on public.transactions for select using (true);
create policy "Admin can manage members" on public.members for all
 using ((auth.jwt()->'app_metadata'->>'role')='admin')
 with check ((auth.jwt()->'app_metadata'->>'role')='admin');
create policy "Admin can manage transactions" on public.transactions for all
 using ((auth.jwt()->'app_metadata'->>'role')='admin')
 with check ((auth.jwt()->'app_metadata'->>'role')='admin');
-- Initial members from the supplied পিকনিক ২০২৬.xlsx sheet.
insert into public.members(serial,name) values
(1,'সুশান্ত মাহাত'),(2,'অনুপ পরামানিক'),(3,'বাপি দাঁ'),(4,'বিশ্বনাথ মাহাত'),
(5,'তাপস সহিস'),(6,'হাবু মাহাত'),(7,'পিন্টু চক্রবর্তী'),(8,'সন্তোষ মাহাত'),
(9,'স্বপন মাহাত'),(10,'বৃহস্পতি মাহাত'),(11,'প্রদ্যুত মহাপাত্র'),(12,'সোমনাথ মাহাত'),
(13,'সুমন সহিস'),(14,'আদালত মাহাত'),(15,'ঈশ্বর মাহাত'),(16,'সত্যজিৎ মন্ডল')
on conflict(serial) do nothing;
-- Initial recorded payments/expenses from the workbook.
insert into public.transactions(type,member_id,amount,description)
select 'payment',m.id,500,'প্রাথমিক জমা' from public.members m
where m.serial in (3,5,6,8,10,11,14,16)
and not exists(select 1 from public.transactions t where t.type='payment' and t.member_id=m.id);
insert into public.transactions(type,member_id,amount,description)
select 'payment',m.id,100,'অতিরিক্ত জমা' from public.members m
where m.serial=3 and not exists(select 1 from public.transactions t where t.type='payment' and t.member_id=m.id and t.amount=100);
insert into public.transactions(type,member_id,amount,description)
select 'payment',m.id,100,'অতিরিক্ত জমা' from public.members m
where m.serial=3 and (select count(*) from public.transactions t where t.type='payment' and t.member_id=m.id and t.amount=100)<2;
insert into public.transactions(type,amount,description)
select 'expense',500,'মুরগী কেনা এডভান্স' where not exists(select 1 from public.transactions where description='মুরগী কেনা এডভান্স');
insert into public.transactions(type,amount,description)
select 'expense',200,'গ্যাসের এডভান্স' where not exists(select 1 from public.transactions where description='গ্যাসের এডভান্স');
alter publication supabase_realtime add table public.members;
alter publication supabase_realtime add table public.transactions;
