import Link from "next/link";
import { Github, Linkedin, Mail, Twitter } from "lucide-react";
import BrandLogo from "./BrandLogo";

export default function Footer() {
  return (
    <footer className="border-t border-line bg-white">
      <div className="section-container py-12">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <BrandLogo href="/" />
            <p className="mt-3.5 max-w-sm text-sm leading-relaxed text-ink-secondary">
              A verified campus platform where college students exchange skills
              directly or through Skill Credits — built for real peer learning
              without financial barriers.
            </p>
            <div className="mt-5 flex items-center gap-2.5">
              {[
                { icon: Twitter, label: "Twitter", href: "#footer" },
                { icon: Linkedin, label: "LinkedIn", href: "#footer" },
                { icon: Github, label: "GitHub", href: "#footer" },
                { icon: Mail, label: "Email", href: "mailto:hello@skillbarter.edu" },
              ].map(({ icon: Icon, label, href }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-paper text-ink-secondary transition-colors hover:border-line-strong hover:text-forest-600"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Platform
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-sm text-ink-secondary">
              <li>
                <Link href="/#how-it-works" className="hover:text-ink">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/#categories" className="hover:text-ink">
                  Skill Categories
                </Link>
              </li>
              <li>
                <Link href="/explore" className="hover:text-ink">
                  Explore Matches
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-ink">
                  Student Verification
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Company & Legal
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-sm text-ink-secondary">
              <li>
                <Link href="/#benefits" className="hover:text-ink">
                  About Us
                </Link>
              </li>
              <li>
                <a href="mailto:hello@skillbarter.edu" className="hover:text-ink">
                  Contact
                </a>
              </li>
              <li>
                <Link href="/#privacy" className="hover:text-ink">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/#terms" className="hover:text-ink">
                  Terms & Conditions
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-line pt-6 text-xs text-ink-muted sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Student Skill-Barter Platform. Built for campus communities.</p>
          <p className="font-mono">Frontend Ready · API Blueprint v1.0</p>
        </div>
      </div>
    </footer>
  );
}
