-- Job applications: public form on the coming-soon page writes here through
-- the API route (anon key, so RLS must allow the insert); only the signed-in
-- owner can read. Résumés land in a private bucket, served to the admin via
-- short-lived signed URLs.

create table job_applications (
  id uuid primary key default gen_random_uuid(),
  location_slug text not null,
  name text not null,
  email text not null,
  phone text not null,
  resume_path text,
  created_at timestamptz not null default now()
);

alter table job_applications enable row level security;

create policy "public insert applications"
  on job_applications for insert with check (true);
create policy "auth read applications"
  on job_applications for select to authenticated using (true);
create policy "auth delete applications"
  on job_applications for delete to authenticated using (true);

-- Private bucket: no public read policy, so résumés are reachable only
-- through signed URLs created by the authenticated admin.
insert into storage.buckets (id, name, public)
values ('resumes', 'resumes', false)
on conflict (id) do nothing;

create policy "public insert resumes bucket"
  on storage.objects for insert with check (bucket_id = 'resumes');
create policy "auth read resumes bucket"
  on storage.objects for select to authenticated using (bucket_id = 'resumes');
create policy "auth delete resumes bucket"
  on storage.objects for delete to authenticated using (bucket_id = 'resumes');
