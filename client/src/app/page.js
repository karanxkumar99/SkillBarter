import Link from "next/link";
import {
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  Award,
  Check,
  Coins,
  ShieldCheck,
  Star,
  Video,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Create Your Student Profile",
    description:
      "Register with your college email (.ac.in or .edu). Once verified, your profile receives 2 starting Skill Credits.",
  },
  {
    step: "02",
    title: "Add Skills You Can Teach",
    description:
      "List subjects, tools, or creative disciplines under OFFER with your proficiency level and weekly availability.",
  },
  {
    step: "03",
    title: "Discover Skills You Want to Learn",
    description:
      "Tag your NEED skills so the matching engine surfaces mutual 1-on-1 swaps or credit-based mentors.",
  },
  {
    step: "04",
    title: "Connect and Exchange Knowledge",
    description:
      "Accept a barter proposal to unlock a shared room with live chat, Jitsi video, checklists, and ratings.",
  },
];

const POPULAR_SKILLS = [
  { name: "Programming", topics: "Python, React.js, DSA, SQL, Web Development" },
  { name: "UI/UX Design", topics: "Wireframing, Figma, Design Systems, Prototyping" },
  { name: "Graphic Design", topics: "Brand Identity, Posters, Typography, Layouts" },
  { name: "Video Editing", topics: "Premiere Pro, DaVinci Resolve, Color Grading" },
  { name: "Communication", topics: "Public Speaking, Debate, Technical Writing" },
  { name: "Academics", topics: "Calculus, Linear Algebra, Probability, Exam Prep" },
  { name: "Marketing", topics: "SEO, Content Strategy, Analytics, Copywriting" },
  { name: "Music", topics: "Acoustic Guitar, Piano, Songwriting, Theory" },
];

const SAMPLE_DIRECTORY_ROWS = [
  {
    initials: "AV",
    name: "Ananya Verma",
    college: "NID Ahmedabad",
    offer: "UI/UX Design",
    need: "Python",
    mode: "Direct Swap",
    rating: "4.94",
    tone: "bg-terra-100 text-terra-700",
  },
  {
    initials: "RD",
    name: "Rohan Deshmukh",
    college: "VIT Vellore",
    offer: "Video Editing",
    need: "DSA",
    mode: "Direct Swap",
    rating: "4.78",
    tone: "bg-forest-100 text-forest-700",
  },
  {
    initials: "MN",
    name: "Meera Nair",
    college: "SRCC Delhi",
    offer: "Public Speaking",
    need: "Excel Modeling",
    mode: "Credit-Based",
    rating: "4.92",
    tone: "bg-slateTeal-100 text-slateTeal-700",
  },
];

const BENEFITS = [
  {
    title: "Learn without spending money",
    description:
      "Trade practical knowledge directly with peers instead of paying for expensive courses or private tutors.",
    icon: ArrowLeftRight,
  },
  {
    title: "Earn Skill Credits",
    description:
      "When a direct swap is not available, teach another student to earn Skill Credits and spend them with any mentor.",
    icon: Coins,
  },
  {
    title: "Connect with college students",
    description:
      "Official .ac.in and .edu email verification keeps the exchange focused on genuine campus learners.",
    icon: ShieldCheck,
  },
  {
    title: "Build your professional network",
    description:
      "Work one-on-one with engineers, designers, editors, and communicators from institutes across India.",
    icon: Video,
  },
  {
    title: "Earn Skill Completion Certificates",
    description:
      "Completed barters record structured session counts, peer reviews, and backend-verifiable completion records.",
    icon: Award,
  },
];

export default function LandingPage() {
  return (
    <div id="home" className="min-h-screen flex flex-col bg-paper">
      <Navbar />

      <main className="flex-1">
        {/* Hero — Clean Editorial Split */}
        <section className="border-b border-line">
          <div className="section-container py-16 sm:py-20 lg:py-24">
            <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-6">
                <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-forest-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-forest-600" />
                  Peer Skill Exchange for Colleges
                </p>

                <h1 className="mt-4 font-display text-4xl font-extrabold leading-[1.08] tracking-[-0.03em] text-ink sm:text-5xl lg:text-[52px]">
                  Learn a Skill.
                  <br />
                  <span className="text-forest-600">Teach a Skill.</span>
                  <br />
                  Grow Together.
                </h1>

                <p className="mt-5 max-w-lg text-base leading-relaxed text-ink-secondary sm:text-[17px]">
                  Exchange practical knowledge with fellow college students
                  without spending money — through direct 1-on-1 barters or
                  earned Skill Credits.
                </p>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Link href="/register" className="btn-primary px-6 py-3 text-sm">
                    Get Started
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link href="/explore" className="btn-secondary px-6 py-3 text-sm">
                    Explore Skills
                  </Link>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line pt-6 text-xs font-medium text-ink-secondary">
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 text-forest-600" />
                    .ac.in &amp; .edu student access
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 text-forest-600" />
                    2 starting Skill Credits
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 text-forest-600" />
                    Chat &amp; Jitsi video built in
                  </span>
                </div>
              </div>

              {/* Realistic Product Workspace Preview */}
              <div className="lg:col-span-6">
                <div className="overflow-hidden rounded-xl border border-line-strong bg-white shadow-lifted">
                  {/* Mock window bar */}
                  <div className="flex items-center justify-between border-b border-line bg-paper-subtle/70 px-4 py-2.5">
                    <div className="flex items-center gap-2 text-xs font-medium text-ink-secondary">
                      <span className="h-2 w-2 rounded-full bg-forest-600" />
                      SkillBarter Directory
                    </div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                      Sample Match View
                    </span>
                  </div>

                  {/* Table header */}
                  <div className="grid grid-cols-12 border-b border-line px-4 py-2 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                    <span className="col-span-5">Student</span>
                    <span className="col-span-4">Exchange</span>
                    <span className="col-span-3 text-right">Mode</span>
                  </div>

                  {/* Rows */}
                  <div className="divide-y divide-line">
                    {SAMPLE_DIRECTORY_ROWS.map((row) => (
                      <div
                        key={row.name}
                        className="grid grid-cols-12 items-center gap-2 px-4 py-3.5 transition-colors hover:bg-paper/50"
                      >
                        <div className="col-span-5 flex items-center gap-2.5 min-w-0">
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display text-[11px] font-bold ${row.tone}`}
                          >
                            {row.initials}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-ink">
                              {row.name}
                            </p>
                            <p className="truncate text-[11px] text-ink-muted">
                              {row.college}
                            </p>
                          </div>
                        </div>

                        <div className="col-span-4 min-w-0 text-[11px]">
                          <p className="truncate font-semibold text-forest-700">
                            {row.offer}
                          </p>
                          <p className="truncate text-terra-600">
                            Needs {row.need}
                          </p>
                        </div>

                        <div className="col-span-3 flex flex-col items-end gap-0.5">
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${
                              row.mode === "Direct Swap"
                                ? "bg-forest-50 text-forest-700"
                                : "bg-slateTeal-50 text-slateTeal-700"
                            }`}
                          >
                            {row.mode}
                          </span>
                          <span className="inline-flex items-center gap-0.5 font-mono text-[10px] text-ink-muted">
                            <Star className="h-2.5 w-2.5 fill-ochre-600 text-ochre-600" />
                            {row.rating}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Active session strip */}
                  <div className="flex items-center justify-between gap-3 border-t border-line bg-forest-50/60 px-4 py-3 text-xs">
                    <div className="flex items-center gap-2 min-w-0 text-forest-800">
                      <Video className="h-4 w-4 shrink-0 text-forest-600" />
                      <span className="truncate font-medium">
                        Barter Room #501 · Python ↔ UI/UX Design
                      </span>
                    </div>
                    <Link
                      href="/dashboard"
                      className="inline-flex shrink-0 items-center gap-1 font-semibold text-forest-700 hover:underline"
                    >
                      Open
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works — Hairline editorial columns */}
        <section id="how-it-works" className="border-b border-line bg-white py-16 sm:py-20">
          <div className="section-container">
            <div className="flex flex-col justify-between gap-4 border-b border-line pb-8 md:flex-row md:items-end">
              <div className="max-w-xl">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-forest-700">
                  How It Works
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-[34px]">
                  Structured around how students actually learn.
                </h2>
              </div>
              <p className="max-w-sm text-sm text-ink-secondary">
                No cold DMs or paid courses — just clear offers, transparent trust
                scores, and shared session rooms.
              </p>
            </div>

            <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {WORKFLOW_STEPS.map((item) => (
                <div key={item.step} className="border-t-2 border-forest-600 pt-5">
                  <span className="font-mono text-xs font-semibold text-ink-muted">
                    {item.step}
                  </span>
                  <h3 className="mt-3 text-base font-semibold text-ink">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Popular Skills — Clean Directory Rows */}
        <section id="skills" className="border-b border-line py-16 sm:py-20">
          <div className="section-container">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-terra-600">
                  Popular Skills
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-[34px]">
                  Explore what students are trading
                </h2>
              </div>
              <Link href="/explore" className="btn-secondary shrink-0 text-xs sm:text-sm">
                View match explorer
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-10 overflow-hidden rounded-xl border border-line bg-white divide-y divide-line md:grid md:grid-cols-2 md:divide-y-0">
              {POPULAR_SKILLS.map((skill, idx) => (
                <Link
                  key={skill.name}
                  href="/explore"
                  className={`group flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-paper/70 ${
                    idx < POPULAR_SKILLS.length - 2 ? "md:border-b md:border-line" : ""
                  } ${idx % 2 === 0 ? "md:border-r md:border-line" : ""}`}
                >
                  <div className="min-w-0">
                    <h3 className="text-[15px] font-semibold text-ink group-hover:text-forest-700">
                      {skill.name}
                    </h3>
                    <p className="mt-0.5 truncate text-xs text-ink-muted">
                      {skill.topics}
                    </p>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-ink-faint transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-forest-600" />
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Platform Benefits — Asymmetric Editorial Split */}
        <section id="benefits" className="border-b border-line bg-white py-16 sm:py-20">
          <div className="section-container">
            <div className="grid gap-12 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-forest-700">
                  About SkillBarter
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-[34px]">
                  A peer economy built on mutual curiosity.
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-ink-secondary sm:text-base">
                  Every college campus has strong coders who want design feedback,
                  editors who want DSA help, and speakers who want technical depth.
                  SkillBarter turns those overlaps into structured, zero-cost exchanges.
                </p>

                <div className="mt-8 rounded-xl border border-forest-700 bg-forest-700 p-6 text-white">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-terra-200">
                    Verified Onboarding
                  </p>
                  <p className="mt-2 font-display text-2xl font-bold">
                    2 Free Starting Skill Credits
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-forest-100/90">
                    Granted upon college email OTP verification so new members can
                    start learning immediately — even before mentoring their first session.
                  </p>
                </div>
              </div>

              <div className="divide-y divide-line border-t border-line lg:col-span-7">
                {BENEFITS.map((benefit) => {
                  const Icon = benefit.icon;
                  return (
                    <div key={benefit.title} className="flex items-start gap-4 py-5">
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-paper text-forest-600">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div>
                        <h3 className="text-[15px] font-semibold text-ink">
                          {benefit.title}
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-ink-secondary">
                          {benefit.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Trust, Safety & FAQ */}
        <section className="border-b border-line py-16 sm:py-20">
          <div className="section-container grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-forest-700">
                Trust &amp; Safety
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                Built around structured, safe peer sessions.
              </h2>
              <ul className="mt-5 space-y-3 text-sm text-ink-secondary">
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-forest-600" />
                  Official .ac.in &amp; .edu student verification handled by the backend.
                </li>
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-forest-600" />
                  Maximum 60 minutes of scheduled learning per student per day to keep exchanges focused.
                </li>
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-forest-600" />
                  Meeting links are published by the platform admin team and unlock 15 minutes before start time.
                </li>
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-forest-600" />
                  Certificates require session completion, mentor approval, and backend verification.
                </li>
              </ul>
            </div>

            <div className="divide-y divide-line border-t border-line lg:col-span-7">
              {[
                {
                  q: "Do I need to pay money to learn a skill?",
                  a: "No. Swap directly 1-on-1 when skills match mutually, or use Skill Credits earned by teaching other students. Every verified student starts with 2 free Skill Credits.",
                },
                {
                  q: "How do Skill Credits work?",
                  a: "When no direct mutual match exists, you can spend a credit to book a mentor session and earn credits whenever you teach another student. Actual credit balances are managed by the backend ledger.",
                },
                {
                  q: "Who creates the video meeting link?",
                  a: "Meeting links (Google Meet or Jitsi Meet) are created and published by the SkillBarter admin team. Students see the link 15 minutes before their scheduled session.",
                },
                {
                  q: "When is a Skill Certificate issued?",
                  a: "A certificate is only unlocked and downloadable after scheduled sessions finish, partner approval is recorded, and backend verification sets its status to Verified & Approved.",
                },
              ].map((faq) => (
                <div key={faq.q} className="py-5">
                  <h3 className="text-[15px] font-semibold text-ink">{faq.q}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                    {faq.a}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Closing Call to Action */}
        <section className="py-16 sm:py-20">
          <div className="section-container">
            <div className="flex flex-col items-start justify-between gap-6 rounded-xl border border-line-strong bg-white px-6 py-10 sm:px-10 lg:flex-row lg:items-center">
              <div className="max-w-xl">
                <h2 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                  Start your first exchange this semester.
                </h2>
                <p className="mt-2 text-sm text-ink-secondary sm:text-base">
                  Create your student profile, add one skill you can teach, and
                  connect with verified peers across campuses.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href="/register" className="btn-primary px-5 py-2.5">
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link href="/login" className="btn-secondary px-5 py-2.5">
                  Log in
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
