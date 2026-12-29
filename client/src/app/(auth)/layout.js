import { ArrowLeftRight, Coins, ShieldCheck } from "lucide-react";
import BrandLogo from "@/components/layout/BrandLogo";

export default function AuthLayout({ children }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-paper">
      {/* Left Brand Panel */}
      <aside className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-forest-700 p-10 text-white">
        <div>
          <BrandLogo href="/" inverted />
          <h2 className="mt-12 font-display text-3xl font-bold leading-tight tracking-tight text-white">
            Learn from peers who know it best. Teach what you already love.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-forest-100/90">
            A calm, verified workspace built exclusively for college students to
            exchange real skills — directly or with Skill Credits.
          </p>

          <div className="mt-10 space-y-4">
            {[
              {
                icon: ShieldCheck,
                title: "Verified campus access",
                text: "Official .ac.in & .edu email verification via 6-digit OTP.",
              },
              {
                icon: ArrowLeftRight,
                title: "Smart dual matchmaking",
                text: "Direct 1-on-1 swaps when skills mirror each other.",
              },
              {
                icon: Coins,
                title: "2 free starting Skill Credits",
                text: "Unlocked immediately after verifying your student email.",
              },
            ].map(({ icon: Icon, title, text }) => (
              <div
                key={title}
                className="flex items-start gap-3.5 rounded-xl border border-white/10 bg-white/5 p-4"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-forest-600 text-terra-200">
                  <Icon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">{title}</p>
                  <p className="mt-0.5 text-xs text-forest-100/80">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-forest-200/70">
          Student Skill-Barter Platform · Built for peer-to-peer mastery
        </p>
      </aside>

      {/* Right Form Panel */}
      <main className="flex flex-col justify-center px-4 py-10 sm:px-8 lg:col-span-7 lg:px-14">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <BrandLogo href="/" />
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
