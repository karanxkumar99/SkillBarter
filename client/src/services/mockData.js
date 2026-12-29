/**
 * FRONTEND PREVIEW MOCK DATASET
 * -----------------------------------------------------------------------
 * Strictly separated from `api.js`. Used ONLY for interactive frontend
 * previews when the Express/MySQL backend is not running and
 * NEXT_PUBLIC_ENABLE_PREVIEW_MODE !== "false".
 *
 * Every field name mirrors the MySQL schema in the project blueprint PDF:
 *   users, user_skills, barter_requests, messages, reviews
 */

export const MOCK_CURRENT_USER = {
  user_id: 1,
  full_name: "Aarav Sharma",
  college_email: "aarav.sharma@iitd.ac.in",
  college_name: "IIT Delhi",
  branch_year: "B.Tech CSE · 3rd Year",
  bio: "Full-stack builder passionate about clean React interfaces, DSA mentoring, and design systems. Looking to trade engineering coaching for hands-on UI/UX and video storytelling.",
  is_verified: true,
  skill_credits: 4,
  trust_score: 4.86,
  avatar_url: null,
  created_at: "2026-09-12T08:30:00Z",
};

export const MOCK_MY_SKILLS = [
  {
    skill_id: 101,
    user_id: 1,
    skill_name: "React.js",
    category: "Technology",
    skill_type: "OFFER",
    proficiency: "ADVANCED",
    availability: "Weekdays, 6–9 PM",
  },
  {
    skill_id: 102,
    user_id: 1,
    skill_name: "Python",
    category: "Technology",
    skill_type: "OFFER",
    proficiency: "ADVANCED",
    availability: "Sat–Sun, 10 AM–1 PM",
  },
  {
    skill_id: 103,
    user_id: 1,
    skill_name: "DSA",
    category: "Academics",
    skill_type: "OFFER",
    proficiency: "INTERMEDIATE",
    availability: "Tue & Thu, 7–8:30 PM",
  },
  {
    skill_id: 201,
    user_id: 1,
    skill_name: "UI/UX Design",
    category: "Design",
    skill_type: "NEED",
    proficiency: "BEGINNER",
    availability: "Evenings (Flexible)",
  },
  {
    skill_id: 202,
    user_id: 1,
    skill_name: "Video Editing",
    category: "Design",
    skill_type: "NEED",
    proficiency: "BEGINNER",
    availability: "Weekends",
  },
  {
    skill_id: 203,
    user_id: 1,
    skill_name: "Public Speaking",
    category: "Communication",
    skill_type: "NEED",
    proficiency: "INTERMEDIATE",
    availability: "Fri–Sun",
  },
];

export const MOCK_STUDENTS = [
  {
    user_id: 2,
    full_name: "Ananya Verma",
    college_email: "ananya.v@nid.edu",
    college_name: "NID Ahmedabad",
    branch_year: "B.Des Interaction · 3rd Year",
    bio: "Interaction design student focused on Figma component libraries, user research, and editorial layouts. Eager to learn Python for creative coding and automation.",
    is_verified: true,
    skill_credits: 5,
    trust_score: 4.94,
    completed_barters: 11,
    avatar_url: null,
    offered_skills: [
      { skill_name: "UI/UX Design", category: "Design", proficiency: "ADVANCED", availability: "Weekdays, 7–9 PM" },
      { skill_name: "Figma Prototyping", category: "Design", proficiency: "ADVANCED", availability: "Weekends" },
    ],
    needed_skills: [
      { skill_name: "Python", category: "Technology", proficiency: "BEGINNER", availability: "Weekdays, 7–9 PM" },
      { skill_name: "React.js", category: "Technology", proficiency: "BEGINNER", availability: "Flexible" },
    ],
  },
  {
    user_id: 3,
    full_name: "Rohan Deshmukh",
    college_email: "rohan.d@vit.ac.in",
    college_name: "VIT Vellore",
    branch_year: "B.Tech IT · 4th Year",
    bio: "Lead editor for our campus film society. Proficient in Premiere Pro, DaVinci Resolve, and color grading. Looking for structured DSA interview prep.",
    is_verified: true,
    skill_credits: 3,
    trust_score: 4.78,
    completed_barters: 7,
    avatar_url: null,
    offered_skills: [
      { skill_name: "Video Editing", category: "Design", proficiency: "ADVANCED", availability: "Sat–Sun, 2–6 PM" },
      { skill_name: "Motion Graphics", category: "Design", proficiency: "INTERMEDIATE", availability: "Weekends" },
    ],
    needed_skills: [
      { skill_name: "DSA", category: "Academics", proficiency: "INTERMEDIATE", availability: "Mon & Wed evenings" },
      { skill_name: "SQL & Databases", category: "Technology", proficiency: "BEGINNER", availability: "Flexible" },
    ],
  },
  {
    user_id: 4,
    full_name: "Meera Nair",
    college_email: "meera.nair@srcc.du.ac.in",
    college_name: "SRCC Delhi",
    branch_year: "B.Com (Hons) · 2nd Year",
    bio: "National parliamentary debater and case-comp finalist. I coach persuasive speaking, pitch structuring, and storytelling.",
    is_verified: true,
    skill_credits: 6,
    trust_score: 4.92,
    completed_barters: 9,
    avatar_url: null,
    offered_skills: [
      { skill_name: "Public Speaking", category: "Communication", proficiency: "ADVANCED", availability: "Tue & Fri, 6–8 PM" },
      { skill_name: "Business Pitching", category: "Business", proficiency: "ADVANCED", availability: "Weekends" },
    ],
    needed_skills: [
      { skill_name: "Excel Modeling", category: "Business", proficiency: "INTERMEDIATE", availability: "Flexible" },
      { skill_name: "Digital Marketing", category: "Business", proficiency: "BEGINNER", availability: "Weekends" },
    ],
  },
  {
    user_id: 5,
    full_name: "Kabir Kulkarni",
    college_email: "kabir.k@bits-pilani.ac.in",
    college_name: "BITS Pilani",
    branch_year: "B.E. Electronics · 3rd Year",
    bio: "Acoustic guitarist and music theory enthusiast with 6+ years of stage experience. Happy to teach fingerstyle, chords, and songwriting basics.",
    is_verified: true,
    skill_credits: 4,
    trust_score: 4.81,
    completed_barters: 6,
    avatar_url: null,
    offered_skills: [
      { skill_name: "Acoustic Guitar", category: "Music", proficiency: "ADVANCED", availability: "Sun, 4–7 PM" },
      { skill_name: "Music Theory", category: "Music", proficiency: "INTERMEDIATE", availability: "Weekends" },
    ],
    needed_skills: [
      { skill_name: "React.js", category: "Technology", proficiency: "BEGINNER", availability: "Tue & Thu evenings" },
    ],
  },
  {
    user_id: 6,
    full_name: "Priya Iyer",
    college_email: "priya.iyer@iimb.ac.in",
    college_name: "IIM Bangalore",
    branch_year: "BBA DBE · 2nd Year",
    bio: "Growth strategist helping student clubs run content and SEO campaigns. Can mentor on social funnels, positioning, and copywriting.",
    is_verified: true,
    skill_credits: 5,
    trust_score: 4.88,
    completed_barters: 8,
    avatar_url: null,
    offered_skills: [
      { skill_name: "Digital Marketing", category: "Business", proficiency: "ADVANCED", availability: "Wed & Sat, 5–7 PM" },
      { skill_name: "Copywriting", category: "Communication", proficiency: "INTERMEDIATE", availability: "Evenings" },
    ],
    needed_skills: [
      { skill_name: "UI/UX Design", category: "Design", proficiency: "BEGINNER", availability: "Weekends" },
      { skill_name: "Python", category: "Technology", proficiency: "BEGINNER", availability: "Flexible" },
    ],
  },
  {
    user_id: 7,
    full_name: "Siddharth Rao",
    college_email: "sid.rao@nitt.edu",
    college_name: "NIT Trichy",
    branch_year: "B.Tech Mechanical · 4th Year",
    bio: "Math TA covering Linear Algebra, Probability, and Calculus III. Clear, visual problem-solving sessions designed for exam readiness.",
    is_verified: true,
    skill_credits: 7,
    trust_score: 4.96,
    completed_barters: 14,
    avatar_url: null,
    offered_skills: [
      { skill_name: "Calculus & Linear Algebra", category: "Academics", proficiency: "ADVANCED", availability: "Mon–Thu, 8–9:30 PM" },
      { skill_name: "Probability & Stats", category: "Academics", proficiency: "ADVANCED", availability: "Weekends" },
    ],
    needed_skills: [
      { skill_name: "Data Visualization", category: "Technology", proficiency: "BEGINNER", availability: "Weekends" },
    ],
  },
];

export const MOCK_BARTERS = [
  {
    barter_id: 501,
    sender_id: 1,
    receiver_id: 2,
    partner_name: "Ananya Verma",
    partner_college: "NID Ahmedabad",
    partner_branch_year: "B.Des Interaction · 3rd Year",
    partner_trust_score: 4.94,
    offered_skill: "Python",
    requested_skill: "UI/UX Design",
    barter_mode: "DIRECT_SWAP",
    total_sessions: 4,
    completed_sessions: 2,
    preferred_timing: "Tue & Thu · 7:30 PM IST",
    meeting_link: "https://meet.jit.si/skillbarter-room-501",
    status: "ACCEPTED",
    direction: "OUTGOING",
    created_at: "2026-12-18T11:20:00Z",
    checklist: [
      { id: "c1", label: "Intro & learning goals alignment", done: true },
      { id: "c2", label: "Session 1: Python basics & Figma auto-layout", done: true },
      { id: "c3", label: "Session 2: Functions + wireframing a mobile screen", done: false },
      { id: "c4", label: "Mini review & feedback swap", done: false },
    ],
  },
  {
    barter_id: 502,
    sender_id: 3,
    receiver_id: 1,
    partner_name: "Rohan Deshmukh",
    partner_college: "VIT Vellore",
    partner_branch_year: "B.Tech IT · 4th Year",
    partner_trust_score: 4.78,
    offered_skill: "Video Editing",
    requested_skill: "DSA",
    barter_mode: "DIRECT_SWAP",
    total_sessions: 3,
    completed_sessions: 0,
    preferred_timing: "Sat · 4:00 PM IST",
    meeting_link: null,
    status: "PENDING",
    direction: "INCOMING",
    created_at: "2026-12-24T15:10:00Z",
    note: "Hey Aarav! Would love to trade DaVinci Resolve editing workflows for structured graph & DP prep.",
    checklist: [
      { id: "c1", label: "Confirm syllabus & software setup", done: false },
      { id: "c2", label: "Session 1: Timeline pacing & BFS/DFS", done: false },
      { id: "c3", label: "Session 2: Color grading & DP patterns", done: false },
    ],
  },
  {
    barter_id: 503,
    sender_id: 1,
    receiver_id: 4,
    partner_name: "Meera Nair",
    partner_college: "SRCC Delhi",
    partner_branch_year: "B.Com (Hons) · 2nd Year",
    partner_trust_score: 4.92,
    offered_skill: "1 Skill Credit",
    requested_skill: "Public Speaking",
    barter_mode: "CREDIT_BASED",
    total_sessions: 2,
    completed_sessions: 0,
    preferred_timing: "Fri · 6:30 PM IST",
    meeting_link: null,
    status: "PENDING",
    direction: "OUTGOING",
    created_at: "2026-12-25T09:45:00Z",
    checklist: [],
  },
  {
    barter_id: 504,
    sender_id: 6,
    receiver_id: 1,
    partner_name: "Priya Iyer",
    partner_college: "IIM Bangalore",
    partner_branch_year: "BBA DBE · 2nd Year",
    partner_trust_score: 4.88,
    offered_skill: "1 Skill Credit",
    requested_skill: "Python",
    barter_mode: "CREDIT_BASED",
    total_sessions: 2,
    completed_sessions: 2,
    preferred_timing: "Wed · 6:00 PM IST",
    meeting_link: "https://meet.jit.si/skillbarter-room-504",
    status: "COMPLETED",
    direction: "INCOMING",
    created_at: "2026-12-03T14:00:00Z",
    checklist: [
      { id: "c1", label: "Pandas CSV cleanup walkthrough", done: true },
      { id: "c2", label: "Automating campaign summary charts", done: true },
    ],
  },
  {
    barter_id: 505,
    sender_id: 5,
    receiver_id: 1,
    partner_name: "Kabir Kulkarni",
    partner_college: "BITS Pilani",
    partner_branch_year: "B.E. Electronics · 3rd Year",
    partner_trust_score: 4.81,
    offered_skill: "Acoustic Guitar",
    requested_skill: "React.js",
    barter_mode: "DIRECT_SWAP",
    total_sessions: 3,
    completed_sessions: 0,
    preferred_timing: "Sun · 5:00 PM IST",
    meeting_link: null,
    status: "REJECTED",
    direction: "INCOMING",
    created_at: "2026-11-28T17:30:00Z",
    checklist: [],
  },
];

export const MOCK_MESSAGES = {
  501: [
    {
      message_id: 1,
      barter_id: 501,
      sender_id: 2,
      sender_name: "Ananya Verma",
      message_text:
        "Hi Aarav! Excited to kick off our Python ↔ UI/UX swap. I shared the Figma starter file for Tuesday's design critique.",
      sent_at: "2026-12-19T13:10:00Z",
    },
    {
      message_id: 2,
      barter_id: 501,
      sender_id: 1,
      sender_name: "Aarav Sharma",
      message_text:
        "Sounds great! I'll prepare a clean notebook covering lists, dictionaries, and writing your first script for parsing survey CSVs.",
      sent_at: "2026-12-19T13:24:00Z",
    },
    {
      message_id: 3,
      barter_id: 501,
      sender_id: 2,
      sender_name: "Ananya Verma",
      message_text:
        "Perfect. Session 1 went super smoothly—let's do auto-layout constraints and Python functions next on Thursday at 7:30 PM?",
      sent_at: "2026-12-22T15:40:00Z",
    },
  ],
  504: [
    {
      message_id: 10,
      barter_id: 504,
      sender_id: 6,
      sender_name: "Priya Iyer",
      message_text: "Thank you for the super practical Pandas walkthrough! Leaving a 5-star review.",
      sent_at: "2026-12-10T14:15:00Z",
    },
  ],
};

export const MOCK_REVIEWS = [
  {
    review_id: 1,
    barter_id: 504,
    reviewer_id: 6,
    reviewer_name: "Priya Iyer",
    reviewer_college: "IIM Bangalore",
    reviewee_id: 1,
    rating: 5,
    comment:
      "Aarav explained Pandas dataframes without jargon and walked through my real marketing CSV. Immediately saved me hours.",
    created_at: "2026-12-10T14:20:00Z",
  },
  {
    review_id: 2,
    barter_id: 492,
    reviewer_id: 7,
    reviewer_name: "Siddharth Rao",
    reviewer_college: "NIT Trichy",
    reviewee_id: 1,
    rating: 5,
    comment:
      "Super structured React hooks session. Came prepared with small examples and answered every edge-case question patiently.",
    created_at: "2026-11-22T18:00:00Z",
  },
  {
    review_id: 3,
    barter_id: 481,
    reviewer_id: 3,
    reviewer_name: "Rohan Deshmukh",
    reviewer_college: "VIT Vellore",
    reviewee_id: 1,
    rating: 4,
    comment: "Great pacing on recursion and trees. Would happily swap again before placements.",
    created_at: "2026-10-30T11:15:00Z",
  },
];

export const MOCK_WALLET_TRANSACTIONS = [
  {
    id: "tx-104",
    type: "EARNED",
    title: "Taught Python to Priya Iyer",
    subtitle: "Barter #504 · Credit-Based Session",
    amount: 2,
    balance_after: 4,
    created_at: "2026-12-10T14:22:00Z",
  },
  {
    id: "tx-103",
    type: "SPENT",
    title: "Learned Case Study Structuring from Meera Nair",
    subtitle: "Barter #496 · Credit-Based Session",
    amount: -1,
    balance_after: 2,
    created_at: "2026-11-25T16:40:00Z",
  },
  {
    id: "tx-102",
    type: "EARNED",
    title: "Taught React.js to Siddharth Rao",
    subtitle: "Barter #492 · Credit-Based Session",
    amount: 1,
    balance_after: 3,
    created_at: "2026-11-22T18:05:00Z",
  },
  {
    id: "tx-101",
    type: "STARTING",
    title: "Welcome Bonus · Verified Student Credits",
    subtitle: "College email verified (is_verified = TRUE)",
    amount: 2,
    balance_after: 2,
    created_at: "2026-09-12T08:31:00Z",
  },
];

export const MOCK_ACTIVITY = [
  {
    id: "a1",
    kind: "REQUEST",
    title: "New barter request from Rohan Deshmukh",
    description: "Offers Video Editing · Wants DSA (Direct Swap)",
    time: "2 hours ago",
  },
  {
    id: "a2",
    kind: "ACCEPTED",
    title: "Barter room active with Ananya Verma",
    description: "Python ↔ UI/UX Design · 2 of 4 sessions completed",
    time: "1 day ago",
  },
  {
    id: "a3",
    kind: "CREDITS",
    title: "Earned +2 Skill Credits",
    description: "Completed Python mentoring for Priya Iyer (5.0★ review)",
    time: "2 weeks ago",
  },
  {
    id: "a4",
    kind: "COMPLETED",
    title: "Session completed with Siddharth Rao",
    description: "React.js fundamentals · Trust Score updated to 4.86",
    time: "1 month ago",
  },
];

/**
 * Pure frontend match computation helper used ONLY in preview mode.
 * Mirrors the blueprint SQL JOIN logic for DIRECT_SWAP vs CREDIT_BASED.
 */
export function computePreviewMatches(mySkills = MOCK_MY_SKILLS, students = MOCK_STUDENTS) {
  const myOfferNames = new Set(
    mySkills.filter((s) => s.skill_type === "OFFER").map((s) => s.skill_name.toLowerCase())
  );
  const myNeedNames = new Set(
    mySkills.filter((s) => s.skill_type === "NEED").map((s) => s.skill_name.toLowerCase())
  );

  return students.map((student) => {
    const theyOfferMatchesMyNeed = student.offered_skills.filter((s) =>
      myNeedNames.has(s.skill_name.toLowerCase())
    );
    const theyNeedMatchesMyOffer = student.needed_skills.filter((s) =>
      myOfferNames.has(s.skill_name.toLowerCase())
    );

    const isDirectSwap =
      theyOfferMatchesMyNeed.length > 0 && theyNeedMatchesMyOffer.length > 0;

    return {
      ...student,
      match_type: isDirectSwap ? "DIRECT_SWAP" : "CREDIT_BASED",
      matched_they_teach: theyOfferMatchesMyNeed.map((s) => s.skill_name),
      matched_you_teach: theyNeedMatchesMyOffer.map((s) => s.skill_name),
      // Honest percentage derived strictly from overlapping offered/needed skill counts
      match_score: isDirectSwap
        ? Math.min(98, 82 + (theyOfferMatchesMyNeed.length + theyNeedMatchesMyOffer.length) * 6)
        : theyOfferMatchesMyNeed.length > 0
          ? 70
          : null,
    };
  });
}

export const MOCK_CERTIFICATES = [
  {
    certificate_id: "SB-2026-PY504",
    barter_id: 504,
    student_name: "Aarav Sharma",
    college_name: "IIT Delhi",
    skill_name: "Python for Data Analysis",
    mentor_name: "Priya Iyer",
    mentor_college: "IIM Bangalore",
    total_sessions: 2,
    completion_date: "2026-12-10T14:22:00Z",
    status: "Verification Pending",
    reason: "Awaiting final backend verification and official PDF signing.",
  },
  {
    certificate_id: "SB-2026-UX501",
    barter_id: 501,
    student_name: "Aarav Sharma",
    college_name: "IIT Delhi",
    skill_name: "UI/UX Design Foundations",
    mentor_name: "Ananya Verma",
    mentor_college: "NID Ahmedabad",
    total_sessions: 4,
    completion_date: null,
    status: "Session Scheduled",
    reason: "Complete all scheduled learning sessions and mentor approval to unlock.",
  },
  {
    certificate_id: "SB-2026-DS502",
    barter_id: 502,
    student_name: "Aarav Sharma",
    college_name: "IIT Delhi",
    skill_name: "Video Editing Fundamentals",
    mentor_name: "Rohan Deshmukh",
    mentor_college: "VIT Vellore",
    total_sessions: 3,
    completion_date: null,
    status: "Pending",
    reason: "Barter request must be accepted and scheduled before eligibility begins.",
  },
];

// Today's local YYYY-MM-DD helper for realistic scheduling previews
function localDateOffset(daysAhead = 0) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export const MOCK_AVAILABILITY_BY_USER = {
  1: {
    Monday: [{ id: "a-mon-1", from: "17:00", to: "19:00" }],
    Tuesday: [{ id: "a-tue-1", from: "18:00", to: "19:30" }],
    Wednesday: [{ id: "a-wed-1", from: "17:00", to: "19:00" }],
    Thursday: [],
    Friday: [{ id: "a-fri-1", from: "17:00", to: "19:00" }],
    Saturday: [{ id: "a-sat-1", from: "10:00", to: "12:00" }],
    Sunday: [],
  },
  2: {
    Monday: [{ id: "b-mon-1", from: "18:00", to: "20:00" }],
    Tuesday: [{ id: "b-tue-1", from: "18:00", to: "20:00" }],
    Wednesday: [{ id: "b-wed-1", from: "18:00", to: "20:00" }],
    Thursday: [{ id: "b-thu-1", from: "18:00", to: "20:00" }],
    Friday: [{ id: "b-fri-1", from: "18:00", to: "20:00" }],
    Saturday: [{ id: "b-sat-1", from: "10:00", to: "13:00" }],
    Sunday: [],
  },
  3: {
    Monday: [{ id: "r-mon-1", from: "19:30", to: "21:00" }],
    Tuesday: [],
    Wednesday: [{ id: "r-wed-1", from: "18:00", to: "20:00" }],
    Thursday: [{ id: "r-thu-1", from: "19:00", to: "21:00" }],
    Friday: [],
    Saturday: [{ id: "r-sat-1", from: "11:00", to: "14:00" }],
    Sunday: [],
  },
};

export const MOCK_LEARNING_PLANS_BY_BARTER = {
  501: {
    workflow_status: "Awaiting Student Approval",
    student_a_approved: false,
    student_b_approved: false,
    plan_by_day: {
      Monday: { teacher: "A", duration_minutes: 60, start_time: "18:00" },
      Tuesday: { teacher: "B", duration_minutes: 60, start_time: "18:00" },
      Wednesday: { teacher: "A", duration_minutes: 60, start_time: "18:00" },
      Thursday: { teacher: "NONE", duration_minutes: 60, start_time: "" },
      Friday: { teacher: "A", duration_minutes: 60, start_time: "18:00" },
      Saturday: { teacher: "B", duration_minutes: 60, start_time: "10:00" },
      Sunday: { teacher: "NONE", duration_minutes: 60, start_time: "" },
    },
  },
};

export const MOCK_SESSIONS = [
  {
    session_id: "SES-1001",
    barter_id: 501,
    student_a_id: 1,
    student_a_name: "Aarav Sharma",
    student_b_id: 2,
    student_b_name: "Ananya Verma",
    teacher_name: "Aarav Sharma",
    learner_name: "Ananya Verma",
    skill_exchanged: "Python → Ananya Verma",
    date: localDateOffset(0),
    start_time: "23:55",
    end_time: "00:25",
    duration_minutes: 30,
    meeting_provider: "Google Meet",
    meeting_link: "https://meet.google.com/skb-demo-501",
    link_published: true,
    status: "Scheduled",
  },
  {
    session_id: "SES-1002",
    barter_id: 501,
    student_a_id: 1,
    student_a_name: "Aarav Sharma",
    student_b_id: 2,
    student_b_name: "Ananya Verma",
    teacher_name: "Ananya Verma",
    learner_name: "Aarav Sharma",
    skill_exchanged: "UI/UX Design → Aarav Sharma",
    date: localDateOffset(2),
    start_time: "18:00",
    end_time: "19:00",
    duration_minutes: 60,
    meeting_provider: "Jitsi Meet",
    meeting_link: "",
    link_published: false,
    status: "Link Pending",
  },
  {
    session_id: "SES-1003",
    barter_id: 504,
    student_a_id: 6,
    student_a_name: "Priya Iyer",
    student_b_id: 1,
    student_b_name: "Aarav Sharma",
    teacher_name: "Aarav Sharma",
    learner_name: "Priya Iyer",
    skill_exchanged: "Python Mentoring (Credit-Based)",
    date: localDateOffset(-6),
    start_time: "17:00",
    end_time: "17:45",
    duration_minutes: 45,
    meeting_provider: "Jitsi Meet",
    meeting_link: "",
    link_published: false,
    status: "Completed",
  },
];

export const MOCK_NOTIFICATIONS = [
  {
    id: "n-1",
    type: "BARTER_REQUEST",
    title: "New barter request from Rohan Deshmukh",
    body: "Barter #SB-502 · Offers Video Editing in exchange for DSA.",
    time: "2 hours ago",
    read: false,
    href: "/barters",
  },
  {
    id: "n-2",
    type: "LINK_PUBLISHED",
    title: "Meeting link published by Admin",
    body: "Session SES-1001 with Ananya Verma has an admin-managed link. It unlocks 15 minutes before start time.",
    time: "5 hours ago",
    read: false,
    href: "/barters",
  },
  {
    id: "n-3",
    type: "CERTIFICATE_STATUS",
    title: "Certificate awaiting verification",
    body: "SB-2026-PY504 (Python for Data Analysis) is currently in Verification Pending status.",
    time: "1 day ago",
    read: true,
    href: "/certificates",
  },
  {
    id: "n-4",
    type: "CREDITS",
    title: "Skill Credit transaction recorded",
    body: "Completed Python mentoring for Priya Iyer (+2 credits in preview ledger).",
    time: "2 weeks ago",
    read: true,
    href: "/wallet",
  },
];

export const MOCK_ADMIN_REPORTS = [
  {
    id: "REP-201",
    subject: "Scheduling dispute · Barter #SB-503",
    reporter: "Meera Nair",
    status: "Open",
    created_at: "2026-12-25T11:00:00Z",
    note: "Requested a reminder before rescheduling next week's session.",
  },
  {
    id: "REP-198",
    subject: "Broken external portfolio link",
    reporter: "Rohan Deshmukh",
    status: "Resolved",
    created_at: "2026-12-12T09:15:00Z",
    note: "Student updated their profile bio with a working link.",
  },
];
