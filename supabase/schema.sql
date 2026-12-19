-- Crystal People (Lite) - Supabase PostgreSQL Schema & Seed Data
-- Run this script in your Supabase Dashboard -> SQL Editor

-- 1. Employees table
create table if not exists public.employees (
  id text primary key,
  name text not null,
  email text not null unique,
  role text not null,
  created_at timestamptz not null default now()
);

-- 2. Monthly Reviews table (one row per employee per month)
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  employee_id text not null references public.employees(id) on delete cascade,
  month text not null, -- Format: YYYY-MM (e.g., '2026-12')
  output_quality integer not null check (output_quality between 1 and 5),
  attendance integer not null check (attendance between 1 and 5),
  teamwork integer not null check (teamwork between 1 and 5),
  comment text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  acknowledged_at timestamptz,
  constraint unique_employee_month unique (employee_id, month)
);

-- Safe migrations for existing DBs
alter table public.employees add column if not exists created_at timestamptz not null default now();
alter table public.reviews add column if not exists updated_at timestamptz not null default now();
alter table public.reviews add column if not exists acknowledged_at timestamptz;

-- Indexes for fast lookups
create index if not exists idx_reviews_employee_month on public.reviews (employee_id, month desc);
create index if not exists idx_reviews_month on public.reviews (month desc);
create index if not exists idx_employees_name on public.employees (name);

-- Enable Row Level Security
-- NOTE: This prototype uses hardcoded login (no Supabase Auth). For demo/prototype we keep
-- anon policies open. The production policies below show the intended RLS model.
alter table public.employees enable row level security;
alter table public.reviews enable row level security;

drop policy if exists "Allow anon read employees" on public.employees;
create policy "Allow anon read employees" on public.employees
  for select to anon, authenticated using (true);

drop policy if exists "Allow anon insert employees" on public.employees;
create policy "Allow anon insert employees" on public.employees
  for insert to anon, authenticated with check (true);

drop policy if exists "Allow anon read reviews" on public.reviews;
create policy "Allow anon read reviews" on public.reviews
  for select to anon, authenticated using (true);

drop policy if exists "Allow anon insert reviews" on public.reviews;
create policy "Allow anon insert reviews" on public.reviews
  for insert to anon, authenticated with check (true);

drop policy if exists "Allow anon update reviews" on public.reviews;
create policy "Allow anon update reviews" on public.reviews
  for update to anon, authenticated using (true) with check (true);

-- PRODUCTION RLS (use when Supabase Auth is enabled; employees.auth_user_id should map to auth.uid())
-- drop policy if exists "Employees read own reviews" on public.reviews;
-- create policy "Employees read own reviews" on public.reviews
--   for select to authenticated
--   using (employee_id = (auth.jwt() ->> 'employee_id'));
-- create policy "Managers manage reviews" on public.reviews
--   for all to authenticated
--   using ((auth.jwt() ->> 'role') = 'manager')
--   with check ((auth.jwt() ->> 'role') = 'manager');

-- Seed 20 Crystal Group Cold Chain employees
insert into public.employees (id, name, email, role) values
  ('emp-01', 'Aarav Sharma', 'aarav.sharma@crystalgroup.in', 'Cold Storage Supervisor'),
  ('emp-02', 'Priya Nair', 'priya.nair@crystalgroup.in', 'Reefer Fleet Coordinator'),
  ('emp-03', 'Rohan Deshmukh', 'rohan.deshmukh@crystalgroup.in', 'HVAC & Chiller Technician'),
  ('emp-04', 'Sneha Iyer', 'sneha.iyer@crystalgroup.in', 'QA & Compliance Analyst'),
  ('emp-05', 'Karan Malhotra', 'karan.malhotra@crystalgroup.in', 'Dispatch Lead'),
  ('emp-06', 'Ananya Verma', 'ananya.verma@crystalgroup.in', 'Inventory Control Specialist'),
  ('emp-07', 'Siddharth Joshi', 'siddharth.joshi@crystalgroup.in', 'Telemetry & IoT Engineer'),
  ('emp-08', 'Meera Krishnan', 'meera.krishnan@crystalgroup.in', 'Pharma Cold-Chain Lead'),
  ('emp-09', 'Aditya Kulkarni', 'aditya.kulkarni@crystalgroup.in', 'Senior Reefer Driver'),
  ('emp-10', 'Divya Patel', 'divya.patel@crystalgroup.in', 'Client Operations Executive'),
  ('emp-11', 'Nikhil Rao', 'nikhil.rao@crystalgroup.in', 'Forklift & Dock Operator'),
  ('emp-12', 'Pooja Gupta', 'pooja.gupta@crystalgroup.in', 'Temperature Audit Specialist'),
  ('emp-13', 'Rahul Menon', 'rahul.menon@crystalgroup.in', 'Maintenance Engineer'),
  ('emp-14', 'Kavya Reddy', 'kavya.reddy@crystalgroup.in', 'Route Optimization Analyst'),
  ('emp-15', 'Arjun Chatterjee', 'arjun.chatterjee@crystalgroup.in', 'Shift Floor Manager'),
  ('emp-16', 'Neha Kapoor', 'neha.kapoor@crystalgroup.in', 'Key Account Coordinator'),
  ('emp-17', 'Varun Bansal', 'varun.bansal@crystalgroup.in', 'Refrigeration Electrician'),
  ('emp-18', 'Rituja Pawar', 'rituja.pawar@crystalgroup.in', 'Dock Scheduling Coordinator'),
  ('emp-19', 'Manish Tiwari', 'manish.tiwari@crystalgroup.in', 'Cold-Chain Safety Officer'),
  ('emp-20', 'Tanvi Kulkarni', 'tanvi.kulkarni@crystalgroup.in', 'Client SLA Analyst')
on conflict (id) do nothing;

-- Manager account (hardcoded login replaced by Supabase row)
insert into public.employees (id, name, email, role) values
  ('mgr-01', 'Vikram Mehta', 'vikram.mehta@crystalgroup.in', 'manager')
on conflict (id) do nothing;

-- Proper SQL format to add a new employee manually (example)
-- insert into public.employees (id, name, email, role)
-- values ('emp-21', 'Isha Singh', 'isha.singh@crystalgroup.in', 'Quality Supervisor')
-- on conflict (id) do nothing;

-- Seed 6 months of reviews (2026-06 to 2026-11) for all 20 employees
insert into public.reviews (employee_id, month, output_quality, attendance, teamwork, comment, created_at) values
  ('emp-01','2026-06',4,4,4,'Maintained stable freezer bay temperatures during peak inbound loads.','2026-06-28T10:00:00Z'),
  ('emp-01','2026-07',4,4,4,'Consistent -18C bay monitoring during summer peak.','2026-07-28T10:00:00Z'),
  ('emp-01','2026-08',4,5,4,'Strong shift punctuality and clean pallet staging.','2026-08-29T11:00:00Z'),
  ('emp-01','2026-09',4,5,4,'Maintained -18C bay compliance across all shifts during monsoon dispatches.','2026-09-28T10:15:00Z'),
  ('emp-01','2026-10',5,5,4,'Zero temperature excursions during Diwali dairy surge. Mentored two new dock operators.','2026-10-29T11:30:00Z'),
  ('emp-01','2026-11',5,4,5,'Streamlined morning handover checklist, cutting bay-door open time by 18%.','2026-11-28T16:45:00Z'),

  ('emp-02','2026-06',4,4,4,'Handled route assignments cleanly during high-volume week.','2026-06-27T09:10:00Z'),
  ('emp-02','2026-07',4,4,4,'Good coordination with drivers and dock team.','2026-07-27T09:10:00Z'),
  ('emp-02','2026-08',4,4,5,'Improved dispatch communication and reduced idle reefer time.','2026-08-28T09:20:00Z'),
  ('emp-02','2026-09',4,4,5,'Coordinated 42 reefer dispatches with 98% on-time arrival.','2026-09-29T09:20:00Z'),
  ('emp-02','2026-10',4,3,4,'Route planning remained solid, though two late check-ins affected morning briefings.','2026-10-30T14:10:00Z'),
  ('emp-02','2026-11',5,5,5,'Bounced back strongly with 100% on-time attendance and zero missed SLA windows.','2026-11-29T15:00:00Z'),

  ('emp-03','2026-06',4,4,4,'Closed maintenance tickets on time and kept chiller logs accurate.','2026-06-28T12:00:00Z'),
  ('emp-03','2026-07',4,4,4,'Preventive checks reduced emergency calls.','2026-07-28T12:00:00Z'),
  ('emp-03','2026-08',5,4,4,'Quick diagnosis on compressor vibration issue prevented downtime.','2026-08-28T12:00:00Z'),
  ('emp-03','2026-09',5,5,4,'Excellent response time during night-shift alarm.','2026-09-28T12:00:00Z'),
  ('emp-03','2026-10',5,5,4,'Resolved compressor pressure drift on Bay 3 ahead of schedule.','2026-10-28T12:00:00Z'),
  ('emp-03','2026-11',4,4,3,'Technical diagnostics remain sharp, but spare-parts logging needs tighter coordination.','2026-11-27T17:15:00Z'),

  ('emp-04','2026-06',5,5,4,'Audit paperwork was complete and easy to trace.','2026-06-26T10:05:00Z'),
  ('emp-04','2026-07',5,5,5,'Strong compliance checks and helpful coaching for new staff.','2026-07-26T10:05:00Z'),
  ('emp-04','2026-08',5,5,5,'Improved checklist quality and reduced documentation errors.','2026-08-27T10:05:00Z'),
  ('emp-04','2026-09',5,5,5,'Handled client compliance query with clear evidence.','2026-09-27T10:05:00Z'),
  ('emp-04','2026-10',5,5,5,'Completed ISO 22000 audit prep with zero non-conformities.','2026-10-29T10:05:00Z'),
  ('emp-04','2026-11',5,5,5,'Automated daily thermal logger verification sheets, saving 4 hours per week.','2026-11-28T11:40:00Z'),

  ('emp-05','2026-06',3,4,3,'Dispatch volume handled, but updates were sometimes late.','2026-06-29T16:00:00Z'),
  ('emp-05','2026-07',3,4,3,'Needs clearer communication during route changes.','2026-07-29T16:00:00Z'),
  ('emp-05','2026-08',3,3,3,'Missed one dispatch confirmation and arrived late twice.','2026-08-30T16:00:00Z'),
  ('emp-05','2026-09',4,4,3,'Improved follow-up, but handoff notes still inconsistent.','2026-09-30T16:00:00Z'),
  ('emp-05','2026-10',3,4,3,'Handled Delhi NCR dispatch volume well, but two unlogged route changes caused ETA confusion.','2026-10-30T16:00:00Z'),
  ('emp-05','2026-11',4,4,4,'Adopted the new dispatch confirmation protocol consistently; escalations dropped to zero.','2026-11-29T18:20:00Z'),

  ('emp-06','2026-06',4,4,4,'Inventory counts were accurate and timely.','2026-06-28T13:00:00Z'),
  ('emp-06','2026-07',4,4,4,'Good stock rotation discipline in frozen section.','2026-07-28T13:00:00Z'),
  ('emp-06','2026-08',4,5,4,'Very reliable attendance and clean reconciliation.','2026-08-28T13:00:00Z'),
  ('emp-06','2026-09',5,5,4,'Reduced picking errors with improved bin labeling.','2026-09-28T13:00:00Z'),
  ('emp-06','2026-10',5,5,4,'Cycle count accuracy reached 99.4% for the month.','2026-10-28T13:00:00Z'),
  ('emp-06','2026-11',5,4,5,'Supported dispatch team during surge and kept records clean.','2026-11-28T13:00:00Z'),

  ('emp-07','2026-06',4,4,3,'Sensor dashboard updates were useful; cross-team updates can improve.','2026-06-27T15:00:00Z'),
  ('emp-07','2026-07',4,4,4,'Resolved alert noise and improved monitoring clarity.','2026-07-27T15:00:00Z'),
  ('emp-07','2026-08',5,4,4,'Delivered reliable telemetry reports for audits.','2026-08-27T15:00:00Z'),
  ('emp-07','2026-09',5,4,4,'Fast response to gateway outage minimized data gaps.','2026-09-27T15:00:00Z'),
  ('emp-07','2026-10',5,5,4,'Built an alert summary that helped supervisors act faster.','2026-10-27T15:00:00Z'),
  ('emp-07','2026-11',4,4,4,'Stable system uptime, but documentation needs more detail.','2026-11-27T15:00:00Z'),

  ('emp-08','2026-06',5,4,5,'Handled pharma client requirements with care and precision.','2026-06-28T09:00:00Z'),
  ('emp-08','2026-07',5,4,5,'Excellent temperature-control documentation.','2026-07-28T09:00:00Z'),
  ('emp-08','2026-08',5,5,5,'Great coordination during vaccine shipment window.','2026-08-28T09:00:00Z'),
  ('emp-08','2026-09',4,5,5,'Reliable execution with strong client communication.','2026-09-28T09:00:00Z'),
  ('emp-08','2026-10',5,5,5,'Zero deviation in pharma lane handling and clear team updates.','2026-10-28T09:00:00Z'),
  ('emp-08','2026-11',5,5,4,'Maintained high quality; could delegate more during peak hours.','2026-11-28T09:00:00Z'),

  ('emp-09','2026-06',4,4,4,'Safe driving and on-time deliveries.','2026-06-29T18:00:00Z'),
  ('emp-09','2026-07',4,3,4,'Delivery quality good but missed one check-in call.','2026-07-29T18:00:00Z'),
  ('emp-09','2026-08',4,4,4,'Improved communication with dispatch.','2026-08-29T18:00:00Z'),
  ('emp-09','2026-09',5,4,4,'No cold-chain breaches and good customer handling.','2026-09-29T18:00:00Z'),
  ('emp-09','2026-10',5,5,5,'Excellent route discipline during festival rush.','2026-10-29T18:00:00Z'),
  ('emp-09','2026-11',4,4,5,'Strong teamwork at docks, maintained safe loading practices.','2026-11-29T18:00:00Z'),

  ('emp-10','2026-06',4,4,5,'Handled client calls calmly and shared clear updates.','2026-06-28T14:00:00Z'),
  ('emp-10','2026-07',4,4,5,'Good follow-up on service tickets.','2026-07-28T14:00:00Z'),
  ('emp-10','2026-08',4,4,4,'Response time improved but documentation can be tighter.','2026-08-28T14:00:00Z'),
  ('emp-10','2026-09',5,4,5,'Proactive client updates prevented escalations.','2026-09-28T14:00:00Z'),
  ('emp-10','2026-10',5,5,5,'Excellent coordination during high-volume client requests.','2026-10-28T14:00:00Z'),
  ('emp-10','2026-11',4,5,5,'Consistent client support and strong ownership.','2026-11-28T14:00:00Z'),

  ('emp-11','2026-06',3,4,3,'Dock work completed but needs better pallet stacking consistency.','2026-06-27T11:00:00Z'),
  ('emp-11','2026-07',3,3,3,'Late for two shifts and missed checklist sign-off once.','2026-07-27T11:00:00Z'),
  ('emp-11','2026-08',3,3,2,'Safety reminders needed repeatedly; teamwork affected during rush.','2026-08-27T11:00:00Z'),
  ('emp-11','2026-09',4,4,3,'Improved punctuality after coaching; keep communication steady.','2026-09-27T11:00:00Z'),
  ('emp-11','2026-10',4,4,4,'Better dock coordination and no safety incidents this month.','2026-10-27T11:00:00Z'),
  ('emp-11','2026-11',4,4,4,'Stable performance and improved shift handovers.','2026-11-27T11:00:00Z'),

  ('emp-12','2026-06',4,5,4,'Accurate temperature logs and good field discipline.','2026-06-28T10:30:00Z'),
  ('emp-12','2026-07',4,5,4,'Consistent audit checks across all routes.','2026-07-28T10:30:00Z'),
  ('emp-12','2026-08',5,5,4,'Caught a calibration issue early and escalated correctly.','2026-08-28T10:30:00Z'),
  ('emp-12','2026-09',5,4,4,'High-quality audits with clear reports.','2026-09-28T10:30:00Z'),
  ('emp-12','2026-10',4,4,4,'Solid month; report submission was one day late once.','2026-10-28T10:30:00Z'),
  ('emp-12','2026-11',5,5,5,'Excellent audit coverage and strong coordination with QA team.','2026-11-28T10:30:00Z'),

  ('emp-13','2026-06',4,4,4,'Preventive maintenance completed as planned.','2026-06-29T12:30:00Z'),
  ('emp-13','2026-07',4,4,4,'Good response on equipment faults.','2026-07-29T12:30:00Z'),
  ('emp-13','2026-08',3,4,3,'Repair quality was fine but closure notes were incomplete.','2026-08-29T12:30:00Z'),
  ('emp-13','2026-09',4,4,4,'Improved documentation and faster turnaround.','2026-09-29T12:30:00Z'),
  ('emp-13','2026-10',4,5,4,'Reliable support during peak operations.','2026-10-29T12:30:00Z'),
  ('emp-13','2026-11',5,5,4,'Proactive checks prevented two potential breakdowns.','2026-11-29T12:30:00Z'),

  ('emp-14','2026-06',5,4,4,'Route plans reduced fuel use and delays.','2026-06-28T16:30:00Z'),
  ('emp-14','2026-07',5,4,4,'Strong analysis and useful weekly route insights.','2026-07-28T16:30:00Z'),
  ('emp-14','2026-08',4,4,4,'Good planning, but one client update was missed.','2026-08-28T16:30:00Z'),
  ('emp-14','2026-09',5,5,4,'Excellent planning during weather disruptions.','2026-09-28T16:30:00Z'),
  ('emp-14','2026-10',5,5,5,'Highly effective route optimization and team coordination.','2026-10-28T16:30:00Z'),
  ('emp-14','2026-11',5,4,5,'Delivered strong results and supported dispatch training.','2026-11-28T16:30:00Z'),

  ('emp-15','2026-06',4,4,5,'Managed floor operations smoothly and supported team.','2026-06-29T17:00:00Z'),
  ('emp-15','2026-07',4,4,4,'Good shift control; can improve report timeliness.','2026-07-29T17:00:00Z'),
  ('emp-15','2026-08',4,5,4,'Consistent leadership and attendance.','2026-08-29T17:00:00Z'),
  ('emp-15','2026-09',5,5,5,'Handled peak shift with no major incidents.','2026-09-29T17:00:00Z'),
  ('emp-15','2026-10',4,4,5,'Strong team support during equipment downtime.','2026-10-29T17:00:00Z'),
  ('emp-15','2026-11',5,4,5,'Clear communication and quick escalation handling.','2026-11-29T17:00:00Z'),

  ('emp-16','2026-06',4,4,4,'Client follow-ups were timely and polite.','2026-06-28T15:00:00Z'),
  ('emp-16','2026-07',4,4,4,'Maintained good SLA updates for key accounts.','2026-07-28T15:00:00Z'),
  ('emp-16','2026-08',3,4,4,'Missed one follow-up email; otherwise steady performance.','2026-08-28T15:00:00Z'),
  ('emp-16','2026-09',4,5,4,'Good ownership and improved responsiveness.','2026-09-28T15:00:00Z'),
  ('emp-16','2026-10',4,5,5,'Handled difficult client escalation professionally.','2026-10-28T15:00:00Z'),
  ('emp-16','2026-11',5,5,5,'Excellent account coordination and proactive reporting.','2026-11-28T15:00:00Z'),

  ('emp-17','2026-06',4,4,3,'Repairs were solid; communication during handover can improve.','2026-06-27T13:30:00Z'),
  ('emp-17','2026-07',4,4,4,'Good technical work and better coordination this month.','2026-07-27T13:30:00Z'),
  ('emp-17','2026-08',5,4,4,'Quickly fixed electrical fault on reefer panel.','2026-08-27T13:30:00Z'),
  ('emp-17','2026-09',4,4,4,'Consistent maintenance support.','2026-09-27T13:30:00Z'),
  ('emp-17','2026-10',3,4,3,'Work quality slipped on one rushed job; recheck needed.','2026-10-27T13:30:00Z'),
  ('emp-17','2026-11',4,4,4,'Recovered well with careful testing and clear updates.','2026-11-27T13:30:00Z'),

  ('emp-18','2026-06',4,4,4,'Dock schedules were mostly accurate.','2026-06-28T09:30:00Z'),
  ('emp-18','2026-07',4,4,4,'Coordinated inbound trucks smoothly.','2026-07-28T09:30:00Z'),
  ('emp-18','2026-08',5,4,5,'Great coordination with warehouse and transport teams.','2026-08-28T09:30:00Z'),
  ('emp-18','2026-09',4,4,4,'Handled schedule changes with calm communication.','2026-09-28T09:30:00Z'),
  ('emp-18','2026-10',4,5,4,'Very punctual and dependable during peak days.','2026-10-28T09:30:00Z'),
  ('emp-18','2026-11',5,5,5,'Excellent dock planning prevented queue buildup.','2026-11-28T09:30:00Z'),

  ('emp-19','2026-06',5,4,4,'Strong safety walkthroughs and clear reporting.','2026-06-29T08:30:00Z'),
  ('emp-19','2026-07',5,5,4,'Excellent safety compliance and attendance.','2026-07-29T08:30:00Z'),
  ('emp-19','2026-08',4,5,4,'Good observations, but incident report was delayed once.','2026-08-29T08:30:00Z'),
  ('emp-19','2026-09',5,5,5,'Led safety drill effectively and improved team awareness.','2026-09-29T08:30:00Z'),
  ('emp-19','2026-10',5,5,5,'No safety incidents and strong coaching on floor.','2026-10-29T08:30:00Z'),
  ('emp-19','2026-11',4,4,5,'Good safety leadership; follow-up documentation can be faster.','2026-11-29T08:30:00Z'),

  ('emp-20','2026-06',4,4,4,'Tracked SLA metrics accurately and shared reports on time.','2026-06-28T16:00:00Z'),
  ('emp-20','2026-07',4,4,4,'Useful SLA trend reporting for operations review.','2026-07-28T16:00:00Z'),
  ('emp-20','2026-08',5,4,4,'Identified repeat delay pattern and proposed fix.','2026-08-28T16:00:00Z'),
  ('emp-20','2026-09',5,5,4,'Strong analysis and consistent reporting.','2026-09-28T16:00:00Z'),
  ('emp-20','2026-10',4,5,5,'Good collaboration with account and dispatch teams.','2026-10-28T16:00:00Z'),
  ('emp-20','2026-11',5,5,5,'Excellent SLA dashboard insights and proactive alerts.','2026-11-28T16:00:00Z')
on conflict (employee_id, month) do nothing;
