-- Campus Loop simulated demo seed data
-- 6 realistic assets and 5 issues across states (including 1 reopened issue and 1 chronic asset)

TRUNCATE TABLE status_events, issue_reports, issues, assets CASCADE;

INSERT INTO assets (id, name, location, zone_type, chronic_flag) VALUES
  ('11111111-1111-4111-8111-111111111101', 'Hostel B Water Cooler #2', 'Hostel B, Ground Floor Corridor', 'hostel', true),
  ('11111111-1111-4111-8111-111111111102', 'Hostel A Washing Machine #1', 'Hostel A, Laundry Bay', 'hostel', false),
  ('11111111-1111-4111-8111-111111111103', 'Chemistry Lab Fume Hood', 'Science Block, Room 204', 'lab', false),
  ('11111111-1111-4111-8111-111111111104', 'Workshop Lathe #3', 'Mechanical Workshop, Bay 3', 'workshop', false),
  ('11111111-1111-4111-8111-111111111105', 'Bio Lab Centrifuge #2', 'Life Sciences Wing, Lab 108', 'lab', false),
  ('11111111-1111-4111-8111-111111111106', 'Carpentry Bay Dust Extractor', 'Woodshop Annex, Station 1', 'workshop', false);

INSERT INTO issues (id, asset_id, title, category, severity, status, report_count, reopen_count, created_at, updated_at) VALUES
  -- 1. Reopened issue on a chronic asset (reopen_count = 3 -> chronic_flag = true)
  (
    '22222222-2222-4222-8222-222222222201',
    '11111111-1111-4111-8111-111111111101',
    'Water cooler leaking onto power strip',
    'electrical',
    'critical',
    'open',
    3,
    3,
    now() - interval '6 days',
    now() - interval '3 hours'
  ),
  -- 2. In-progress critical lab issue
  (
    '22222222-2222-4222-8222-222222222202',
    '11111111-1111-4111-8111-111111111103',
    'Fume hood exhaust suction weak with burning smell',
    'equipment',
    'critical',
    'in_progress',
    2,
    0,
    now() - interval '2 days',
    now() - interval '5 hours'
  ),
  -- 3. Fix posted awaiting reporter verification
  (
    '22222222-2222-4222-8222-222222222203',
    '11111111-1111-4111-8111-111111111102',
    'Washing machine drain pipe flooding laundry floor',
    'plumbing',
    'medium',
    'fix_posted',
    2,
    0,
    now() - interval '3 days',
    now() - interval '1 hour'
  ),
  -- 4. Newly opened workshop issue
  (
    '22222222-2222-4222-8222-222222222204',
    '11111111-1111-4111-8111-111111111104',
    'Lathe chuck guard latch loose during spin-up',
    'equipment',
    'medium',
    'open',
    1,
    0,
    now() - interval '12 hours',
    now() - interval '12 hours'
  ),
  -- 5. Verified closed issue (leaves Bio Lab Centrifuge #2 free for fresh reports)
  (
    '22222222-2222-4222-8222-222222222205',
    '11111111-1111-4111-8111-111111111105',
    'Centrifuge lid interlock sensor sticking',
    'equipment',
    'low',
    'verified_closed',
    1,
    0,
    now() - interval '5 days',
    now() - interval '1 day'
  );

INSERT INTO issue_reports (id, issue_id, reporter_id, raw_transcript, translated_text, language, severity, created_at) VALUES
  (
    '33333333-3333-4333-8333-333333333301',
    '22222222-2222-4222-8222-222222222201',
    'demo-reporter-arjun',
    'Hostel B ground floor water cooler ke neeche se paani beh raha hai aur bijli ke board par ja raha hai.',
    'Water is leaking from underneath Hostel B ground floor water cooler onto the electrical outlet board.',
    'hi',
    'critical',
    now() - interval '6 days'
  ),
  (
    '33333333-3333-4333-8333-333333333302',
    '22222222-2222-4222-8222-222222222201',
    'demo-reporter-meera',
    'Cooler still shocking when touched near the steel tray.',
    'Cooler still shocking when touched near the steel tray.',
    'en',
    'critical',
    now() - interval '4 days'
  ),
  (
    '33333333-3333-4333-8333-333333333303',
    '22222222-2222-4222-8222-222222222201',
    'demo-reporter-ravi',
    'தண்ணீர் கூலர் மறுபடியும் ஒழுகுது, ஸ்விட்ச் பக்கத்தில் ஈரமாக இருக்கு.',
    'The water cooler is leaking again and it is wet near the power switch.',
    'ta',
    'critical',
    now() - interval '3 hours'
  ),
  (
    '33333333-3333-4333-8333-333333333304',
    '22222222-2222-4222-8222-222222222202',
    'demo-reporter-priya',
    'Chemistry lab fume hood suction is very weak and smells like burnt belt.',
    'Chemistry lab fume hood suction is very weak and smells like burnt belt.',
    'en',
    'critical',
    now() - interval '2 days'
  ),
  (
    '33333333-3333-4333-8333-333333333305',
    '22222222-2222-4222-8222-222222222202',
    'demo-reporter-kabir',
    'Fume hood alarm keeps beeping during titration prep.',
    'Fume hood alarm keeps beeping during titration prep.',
    'en',
    'medium',
    now() - interval '1 day'
  ),
  (
    '33333333-3333-4333-8333-333333333306',
    '22222222-2222-4222-8222-222222222203',
    'demo-reporter-sana',
    'Hostel A washing machine 1 pipe nikal gaya hai, poora floor geela hai.',
    'Hostel A washing machine 1 drain pipe came loose and the whole floor is wet.',
    'hi',
    'medium',
    now() - interval '3 days'
  ),
  (
    '33333333-3333-4333-8333-333333333307',
    '22222222-2222-4222-8222-222222222203',
    'demo-reporter-arjun',
    'Floor is still slippery near machine #1 during spin cycle.',
    'Floor is still slippery near machine #1 during spin cycle.',
    'en',
    'low',
    now() - interval '2 days'
  ),
  (
    '33333333-3333-4333-8333-333333333308',
    '22222222-2222-4222-8222-222222222204',
    'demo-reporter-vikram',
    'Lathe #3 ka safety guard lock dheela ho raha hai chalate waqt.',
    'The safety guard latch on Lathe #3 loosens while running.',
    'hi',
    'medium',
    now() - interval '12 hours'
  ),
  (
    '33333333-3333-4333-8333-333333333309',
    '22222222-2222-4222-8222-222222222205',
    'demo-reporter-priya',
    'Centrifuge #2 lid button sticks and takes three presses to latch.',
    'Centrifuge #2 lid button sticks and takes three presses to latch.',
    'en',
    'low',
    now() - interval '5 days'
  );

INSERT INTO status_events (id, issue_id, actor_role, action, note, created_at) VALUES
  -- Timeline for Issue 1 (reopened 3 times, flagged chronic)
  ('44444444-4444-4444-8444-444444444401', '22222222-2222-4222-8222-222222222201', 'reporter', 'reported', 'Water leaking onto electrical outlet board.', now() - interval '6 days'),
  ('44444444-4444-4444-8444-444444444402', '22222222-2222-4222-8222-222222222201', 'staff', 'fix_posted', 'Tightened drain elbow and dried floor.', now() - interval '5 days'),
  ('44444444-4444-4444-8444-444444444403', '22222222-2222-4222-8222-222222222201', 'reporter', 'reopened', 'Still leaking after two hours of use.', now() - interval '4 days 12 hours'),
  ('44444444-4444-4444-8444-444444444404', '22222222-2222-4222-8222-222222222201', 'reporter', 'joined', 'Cooler still shocking when touched near steel tray.', now() - interval '4 days'),
  ('44444444-4444-4444-8444-444444444405', '22222222-2222-4222-8222-222222222201', 'staff', 'fix_posted', 'Replaced rubber washer and taped power strip.', now() - interval '3 days'),
  ('44444444-4444-4444-8444-444444444406', '22222222-2222-4222-8222-222222222201', 'reporter', 'reopened', 'Washer burst again overnight.', now() - interval '2 days'),
  ('44444444-4444-4444-8444-444444444407', '22222222-2222-4222-8222-222222222201', 'staff', 'fix_posted', 'Reseated internal float valve.', now() - interval '1 day'),
  ('44444444-4444-4444-8444-444444444408', '22222222-2222-4222-8222-222222222201', 'reporter', 'reopened', 'Water still pooling near switchboard.', now() - interval '3 hours'),
  ('44444444-4444-4444-8444-444444444409', '22222222-2222-4222-8222-222222222201', 'system', 'chronic_flagged', 'Asset reached 3 reopened fixes and was flagged as a chronic failure.', now() - interval '3 hours'),

  -- Timeline for Issue 2 (in_progress)
  ('44444444-4444-4444-8444-444444444410', '22222222-2222-4222-8222-222222222202', 'reporter', 'reported', 'Weak exhaust suction and burnt belt smell.', now() - interval '2 days'),
  ('44444444-4444-4444-8444-444444444411', '22222222-2222-4222-8222-222222222202', 'reporter', 'joined', 'Fume hood alarm beeping during prep.', now() - interval '1 day'),
  ('44444444-4444-4444-8444-444444444412', '22222222-2222-4222-8222-222222222202', 'staff', 'started_work', 'Isolated hood circuit; replacement blower belt ordered.', now() - interval '5 hours'),

  -- Timeline for Issue 3 (fix_posted)
  ('44444444-4444-4444-8444-444444444413', '22222222-2222-4222-8222-222222222203', 'reporter', 'reported', 'Drain pipe came loose and flooded floor.', now() - interval '3 days'),
  ('44444444-4444-4444-8444-444444444414', '22222222-2222-4222-8222-222222222203', 'reporter', 'joined', 'Floor still slippery during spin cycle.', now() - interval '2 days'),
  ('44444444-4444-4444-8444-444444444415', '22222222-2222-4222-8222-222222222203', 'staff', 'fix_posted', 'Installed new hose clamp and tested full rinse cycle.', now() - interval '1 hour'),

  -- Timeline for Issue 4 (open)
  ('44444444-4444-4444-8444-444444444416', '22222222-2222-4222-8222-222222222204', 'reporter', 'reported', 'Lathe #3 safety guard latch loosens while running.', now() - interval '12 hours'),

  -- Timeline for Issue 5 (verified_closed)
  ('44444444-4444-4444-8444-444444444417', '22222222-2222-4222-8222-222222222205', 'reporter', 'reported', 'Lid interlock sensor sticking.', now() - interval '5 days'),
  ('44444444-4444-4444-8444-444444444418', '22222222-2222-4222-8222-222222222205', 'staff', 'fix_posted', 'Cleaned latch microswitch and lubricated hinge.', now() - interval '2 days'),
  ('44444444-4444-4444-8444-444444444419', '22222222-2222-4222-8222-222222222205', 'reporter', 'verified_closed', 'Tested 5 runs, lid latches cleanly on first press.', now() - interval '1 day');
