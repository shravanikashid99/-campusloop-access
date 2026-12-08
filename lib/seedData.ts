import type { Asset, Issue, IssueReport, StatusEvent } from "./types";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

function ago(ms: number, now: number): string {
  return new Date(now - ms).toISOString();
}

export function buildDemoSeedData(now = Date.now()): {
  assets: Asset[];
  issues: Issue[];
  reports: IssueReport[];
  events: StatusEvent[];
} {
  const assets: Asset[] = [
    {
      id: "11111111-1111-4111-8111-111111111101",
      name: "Hostel B Water Cooler #2",
      location: "Hostel B, Ground Floor Corridor",
      zone_type: "hostel",
      chronic_flag: true,
    },
    {
      id: "11111111-1111-4111-8111-111111111102",
      name: "Hostel A Washing Machine #1",
      location: "Hostel A, Laundry Bay",
      zone_type: "hostel",
      chronic_flag: false,
    },
    {
      id: "11111111-1111-4111-8111-111111111103",
      name: "Chemistry Lab Fume Hood",
      location: "Science Block, Room 204",
      zone_type: "lab",
      chronic_flag: false,
    },
    {
      id: "11111111-1111-4111-8111-111111111104",
      name: "Workshop Lathe #3",
      location: "Mechanical Workshop, Bay 3",
      zone_type: "workshop",
      chronic_flag: false,
    },
    {
      id: "11111111-1111-4111-8111-111111111105",
      name: "Bio Lab Centrifuge #2",
      location: "Life Sciences Wing, Lab 108",
      zone_type: "lab",
      chronic_flag: false,
    },
    {
      id: "11111111-1111-4111-8111-111111111106",
      name: "Carpentry Bay Dust Extractor",
      location: "Woodshop Annex, Station 1",
      zone_type: "workshop",
      chronic_flag: false,
    },
  ];

  const issues: Issue[] = [
    {
      id: "22222222-2222-4222-8222-222222222201",
      asset_id: "11111111-1111-4111-8111-111111111101",
      title: "Water cooler leaking onto power strip",
      category: "electrical",
      severity: "critical",
      status: "open",
      report_count: 3,
      reopen_count: 3,
      created_at: ago(6 * DAY, now),
      updated_at: ago(3 * HOUR, now),
    },
    {
      id: "22222222-2222-4222-8222-222222222202",
      asset_id: "11111111-1111-4111-8111-111111111103",
      title: "Fume hood exhaust suction weak with burning smell",
      category: "equipment",
      severity: "critical",
      status: "in_progress",
      report_count: 2,
      reopen_count: 0,
      created_at: ago(2 * DAY, now),
      updated_at: ago(5 * HOUR, now),
    },
    {
      id: "22222222-2222-4222-8222-222222222203",
      asset_id: "11111111-1111-4111-8111-111111111102",
      title: "Washing machine drain pipe flooding laundry floor",
      category: "plumbing",
      severity: "medium",
      status: "fix_posted",
      report_count: 2,
      reopen_count: 0,
      created_at: ago(3 * DAY, now),
      updated_at: ago(1 * HOUR, now),
    },
    {
      id: "22222222-2222-4222-8222-222222222204",
      asset_id: "11111111-1111-4111-8111-111111111104",
      title: "Lathe chuck guard latch loose during spin-up",
      category: "equipment",
      severity: "medium",
      status: "open",
      report_count: 1,
      reopen_count: 0,
      created_at: ago(12 * HOUR, now),
      updated_at: ago(12 * HOUR, now),
    },
    {
      id: "22222222-2222-4222-8222-222222222205",
      asset_id: "11111111-1111-4111-8111-111111111105",
      title: "Centrifuge lid interlock sensor sticking",
      category: "equipment",
      severity: "low",
      status: "verified_closed",
      report_count: 1,
      reopen_count: 0,
      created_at: ago(5 * DAY, now),
      updated_at: ago(1 * DAY, now),
    },
  ];

  const reports: IssueReport[] = [
    {
      id: "33333333-3333-4333-8333-333333333301",
      issue_id: "22222222-2222-4222-8222-222222222201",
      reporter_id: "demo-reporter-arjun",
      raw_transcript:
        "Hostel B ground floor water cooler ke neeche se paani beh raha hai aur bijli ke board par ja raha hai.",
      translated_text:
        "Water is leaking from underneath Hostel B ground floor water cooler onto the electrical outlet board.",
      language: "hi",
      severity: "critical",
      created_at: ago(6 * DAY, now),
    },
    {
      id: "33333333-3333-4333-8333-333333333302",
      issue_id: "22222222-2222-4222-8222-222222222201",
      reporter_id: "demo-reporter-meera",
      raw_transcript: "Cooler still shocking when touched near the steel tray.",
      translated_text:
        "Cooler still shocking when touched near the steel tray.",
      language: "en",
      severity: "critical",
      created_at: ago(4 * DAY, now),
    },
    {
      id: "33333333-3333-4333-8333-333333333303",
      issue_id: "22222222-2222-4222-8222-222222222201",
      reporter_id: "demo-reporter-ravi",
      raw_transcript:
        "தண்ணீர் கூலர் மறுபடியும் ஒழுகுது, ஸ்விட்ச் பக்கத்தில் ஈரமாக இருக்கு.",
      translated_text:
        "The water cooler is leaking again and it is wet near the power switch.",
      language: "ta",
      severity: "critical",
      created_at: ago(3 * HOUR, now),
    },
    {
      id: "33333333-3333-4333-8333-333333333304",
      issue_id: "22222222-2222-4222-8222-222222222202",
      reporter_id: "demo-reporter-priya",
      raw_transcript:
        "Chemistry lab fume hood suction is very weak and smells like burnt belt.",
      translated_text:
        "Chemistry lab fume hood suction is very weak and smells like burnt belt.",
      language: "en",
      severity: "critical",
      created_at: ago(2 * DAY, now),
    },
    {
      id: "33333333-3333-4333-8333-333333333305",
      issue_id: "22222222-2222-4222-8222-222222222202",
      reporter_id: "demo-reporter-kabir",
      raw_transcript: "Fume hood alarm keeps beeping during titration prep.",
      translated_text: "Fume hood alarm keeps beeping during titration prep.",
      language: "en",
      severity: "medium",
      created_at: ago(1 * DAY, now),
    },
    {
      id: "33333333-3333-4333-8333-333333333306",
      issue_id: "22222222-2222-4222-8222-222222222203",
      reporter_id: "demo-reporter-sana",
      raw_transcript:
        "Hostel A washing machine 1 pipe nikal gaya hai, poora floor geela hai.",
      translated_text:
        "Hostel A washing machine 1 drain pipe came loose and the whole floor is wet.",
      language: "hi",
      severity: "medium",
      created_at: ago(3 * DAY, now),
    },
    {
      id: "33333333-3333-4333-8333-333333333307",
      issue_id: "22222222-2222-4222-8222-222222222203",
      reporter_id: "demo-reporter-arjun",
      raw_transcript:
        "Floor is still slippery near machine #1 during spin cycle.",
      translated_text:
        "Floor is still slippery near machine #1 during spin cycle.",
      language: "en",
      severity: "low",
      created_at: ago(2 * DAY, now),
    },
    {
      id: "33333333-3333-4333-8333-333333333308",
      issue_id: "22222222-2222-4222-8222-222222222204",
      reporter_id: "demo-reporter-vikram",
      raw_transcript:
        "Lathe #3 ka safety guard lock dheela ho raha hai chalate waqt.",
      translated_text:
        "The safety guard latch on Lathe #3 loosens while running.",
      language: "hi",
      severity: "medium",
      created_at: ago(12 * HOUR, now),
    },
    {
      id: "33333333-3333-4333-8333-333333333309",
      issue_id: "22222222-2222-4222-8222-222222222205",
      reporter_id: "demo-reporter-priya",
      raw_transcript:
        "Centrifuge #2 lid button sticks and takes three presses to latch.",
      translated_text:
        "Centrifuge #2 lid button sticks and takes three presses to latch.",
      language: "en",
      severity: "low",
      created_at: ago(5 * DAY, now),
    },
  ];

  const events: StatusEvent[] = [
    {
      id: "44444444-4444-4444-8444-444444444401",
      issue_id: "22222222-2222-4222-8222-222222222201",
      actor_role: "reporter",
      action: "reported",
      note: "Water leaking onto electrical outlet board.",
      created_at: ago(6 * DAY, now),
    },
    {
      id: "44444444-4444-4444-8444-444444444402",
      issue_id: "22222222-2222-4222-8222-222222222201",
      actor_role: "staff",
      action: "fix_posted",
      note: "Tightened drain elbow and dried floor.",
      created_at: ago(5 * DAY, now),
    },
    {
      id: "44444444-4444-4444-8444-444444444403",
      issue_id: "22222222-2222-4222-8222-222222222201",
      actor_role: "reporter",
      action: "reopened",
      note: "Still leaking after two hours of use.",
      created_at: ago(4 * DAY + 12 * HOUR, now),
    },
    {
      id: "44444444-4444-4444-8444-444444444404",
      issue_id: "22222222-2222-4222-8222-222222222201",
      actor_role: "reporter",
      action: "joined",
      note: "Cooler still shocking when touched near steel tray.",
      created_at: ago(4 * DAY, now),
    },
    {
      id: "44444444-4444-4444-8444-444444444405",
      issue_id: "22222222-2222-4222-8222-222222222201",
      actor_role: "staff",
      action: "fix_posted",
      note: "Replaced rubber washer and taped power strip.",
      created_at: ago(3 * DAY, now),
    },
    {
      id: "44444444-4444-4444-8444-444444444406",
      issue_id: "22222222-2222-4222-8222-222222222201",
      actor_role: "reporter",
      action: "reopened",
      note: "Washer burst again overnight.",
      created_at: ago(2 * DAY, now),
    },
    {
      id: "44444444-4444-4444-8444-444444444407",
      issue_id: "22222222-2222-4222-8222-222222222201",
      actor_role: "staff",
      action: "fix_posted",
      note: "Reseated internal float valve.",
      created_at: ago(1 * DAY, now),
    },
    {
      id: "44444444-4444-4444-8444-444444444408",
      issue_id: "22222222-2222-4222-8222-222222222201",
      actor_role: "reporter",
      action: "reopened",
      note: "Water still pooling near switchboard.",
      created_at: ago(3 * HOUR, now),
    },
    {
      id: "44444444-4444-4444-8444-444444444409",
      issue_id: "22222222-2222-4222-8222-222222222201",
      actor_role: "system",
      action: "chronic_flagged",
      note: "Asset reached 3 reopened fixes and was flagged as a chronic failure.",
      created_at: ago(3 * HOUR, now),
    },
    {
      id: "44444444-4444-4444-8444-444444444410",
      issue_id: "22222222-2222-4222-8222-222222222202",
      actor_role: "reporter",
      action: "reported",
      note: "Weak exhaust suction and burnt belt smell.",
      created_at: ago(2 * DAY, now),
    },
    {
      id: "44444444-4444-4444-8444-444444444411",
      issue_id: "22222222-2222-4222-8222-222222222202",
      actor_role: "reporter",
      action: "joined",
      note: "Fume hood alarm beeping during prep.",
      created_at: ago(1 * DAY, now),
    },
    {
      id: "44444444-4444-4444-8444-444444444412",
      issue_id: "22222222-2222-4222-8222-222222222202",
      actor_role: "staff",
      action: "started_work",
      note: "Isolated hood circuit; replacement blower belt ordered.",
      created_at: ago(5 * HOUR, now),
    },
    {
      id: "44444444-4444-4444-8444-444444444413",
      issue_id: "22222222-2222-4222-8222-222222222203",
      actor_role: "reporter",
      action: "reported",
      note: "Drain pipe came loose and flooded floor.",
      created_at: ago(3 * DAY, now),
    },
    {
      id: "44444444-4444-4444-8444-444444444414",
      issue_id: "22222222-2222-4222-8222-222222222203",
      actor_role: "reporter",
      action: "joined",
      note: "Floor still slippery during spin cycle.",
      created_at: ago(2 * DAY, now),
    },
    {
      id: "44444444-4444-4444-8444-444444444415",
      issue_id: "22222222-2222-4222-8222-222222222203",
      actor_role: "staff",
      action: "fix_posted",
      note: "Installed new hose clamp and tested full rinse cycle.",
      created_at: ago(1 * HOUR, now),
    },
    {
      id: "44444444-4444-4444-8444-444444444416",
      issue_id: "22222222-2222-4222-8222-222222222204",
      actor_role: "reporter",
      action: "reported",
      note: "Lathe #3 safety guard latch loosens while running.",
      created_at: ago(12 * HOUR, now),
    },
    {
      id: "44444444-4444-4444-8444-444444444417",
      issue_id: "22222222-2222-4222-8222-222222222205",
      actor_role: "reporter",
      action: "reported",
      note: "Lid interlock sensor sticking.",
      created_at: ago(5 * DAY, now),
    },
    {
      id: "44444444-4444-4444-8444-444444444418",
      issue_id: "22222222-2222-4222-8222-222222222205",
      actor_role: "staff",
      action: "fix_posted",
      note: "Cleaned latch microswitch and lubricated hinge.",
      created_at: ago(2 * DAY, now),
    },
    {
      id: "44444444-4444-4444-8444-444444444419",
      issue_id: "22222222-2222-4222-8222-222222222205",
      actor_role: "reporter",
      action: "verified_closed",
      note: "Tested 5 runs, lid latches cleanly on first press.",
      created_at: ago(1 * DAY, now),
    },
  ];

  return { assets, issues, reports, events };
}
