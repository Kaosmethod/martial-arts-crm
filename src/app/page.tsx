import Link from "next/link";
import { Shield, Calendar, CreditCard, Users, Megaphone, ChevronRight } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#0f0f1a] text-white">
      {/* Nav */}
      <header className="border-b border-[#2a2a4a]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#c53030] text-sm font-bold">
              M
            </div>
            <span className="text-lg font-semibold">Martial CRM</span>
          </div>
          <div className="flex items-center gap-4">
            <Link
              href="/login"
              className="text-sm text-[#a0aec0] transition-colors hover:text-white"
            >
              Sign In
            </Link>
            <Link
              href="/login"
              className="rounded-lg bg-[#c53030] px-4 py-2 text-sm font-medium transition-colors hover:bg-[#9b2c2c]"
            >
              Get Started Free
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-5xl px-6 py-24 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#c53030]/30 bg-[#c53030]/10 px-4 py-1.5 text-sm text-[#c53030]">
          <Shield className="h-4 w-4" /> Built by a martial artist, for martial arts schools
        </div>
        <h1 className="mt-6 text-5xl font-bold leading-tight">
          CRM, scheduling, billing, & marketing.
          <br />
          <span className="text-[#c53030]">One flat price. No surprises.</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-[#a0aec0]">
          $100/month. Every feature. Unlimited students. No contracts.
          Built by someone who actually trains — not another generic fitness platform.
        </p>
        <div className="mt-10 flex items-center justify-center gap-4">
          <Link
            href="/login"
            className="flex items-center gap-2 rounded-lg bg-[#c53030] px-8 py-3 text-base font-semibold transition-colors hover:bg-[#9b2c2c]"
          >
            Start Free Trial <ChevronRight className="h-4 w-4" />
          </Link>
          <Link
            href="#features"
            className="flex items-center gap-2 rounded-lg border border-[#2a2a4a] px-8 py-3 text-base font-semibold text-[#a0aec0] transition-colors hover:border-white hover:text-white"
          >
            See Features
          </Link>
        </div>
        <p className="mt-4 text-sm text-[#5a5a7a]">No credit card required. Cancel anytime.</p>
      </section>

      {/* Pricing */}
      <section className="border-t border-[#2a2a4a] py-20">
        <div className="mx-auto max-w-5xl px-6 text-center">
          <h2 className="text-3xl font-bold">Simple, transparent pricing</h2>
          <p className="mt-3 text-[#a0aec0]">No student-count tiers. No feature gating. No price creep.</p>
          <div className="mt-12 grid gap-8 md:grid-cols-2">
            <div className="rounded-xl border border-[#2a2a4a] bg-[#1a1a2e] p-8 text-left">
              <h3 className="text-xl font-semibold">Dojo Plan</h3>
              <p className="mt-2 text-4xl font-bold">$100<span className="text-lg font-normal text-[#a0aec0]">/month</span></p>
              <ul className="mt-6 space-y-3 text-sm text-[#a0aec0]">
                <li className="flex items-center gap-2">✓ Single location</li>
                <li className="flex items-center gap-2">✓ Unlimited students</li>
                <li className="flex items-center gap-2">✓ All features included</li>
                <li className="flex items-center gap-2">✓ No contract</li>
                <li className="flex items-center gap-2">✓ Cancel anytime</li>
              </ul>
              <Link
                href="/login"
                className="mt-8 flex w-full items-center justify-center rounded-lg bg-[#c53030] py-3 text-sm font-semibold transition-colors hover:bg-[#9b2c2c]"
              >
                Start Free Trial
              </Link>
            </div>
            <div className="rounded-xl border border-[#2a2a4a] bg-[#1a1a2e] p-8 text-left">
              <h3 className="text-xl font-semibold">Federation Plan</h3>
              <p className="mt-2 text-4xl font-bold">Custom<span className="text-lg font-normal text-[#a0aec0]">/quote</span></p>
              <ul className="mt-6 space-y-3 text-sm text-[#a0aec0]">
                <li className="flex items-center gap-2">✓ Multi-location chains</li>
                <li className="flex items-center gap-2">✓ Associations & federations</li>
                <li className="flex items-center gap-2">✓ Consolidated reporting</li>
                <li className="flex items-center gap-2">✓ Dedicated support</li>
                <li className="flex items-center gap-2">✓ Custom onboarding</li>
              </ul>
              <Link
                href="#"
                className="mt-8 flex w-full items-center justify-center rounded-lg border border-[#2a2a4a] py-3 text-sm font-semibold text-[#a0aec0] transition-colors hover:border-white hover:text-white"
              >
                Contact Sales
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="border-t border-[#2a2a4a] py-20">
        <div className="mx-auto max-w-5xl px-6">
          <h2 className="text-center text-3xl font-bold">Everything you need to run your school</h2>
          <p className="mt-3 text-center text-[#a0aec0]">No add-ons. No upsells. Just one flat price.</p>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: Users, title: "CRM", desc: "Student profiles with full rank/belt progression history, family linking, medical flags, waiver tracking, and instructor notes." },
              { icon: Calendar, title: "Scheduling & Attendance", desc: "Class templates, mat space limits, waitlists, skill-level prerequisites, kiosk mode, and offline check-ins." },
              { icon: CreditCard, title: "Billing", desc: "Membership types (monthly/annual/drop-in/family), auto-invoicing, belt testing fees, and retail integration." },
              { icon: Megaphone, title: "Email & SMS Marketing", desc: "Lifecycle campaigns, dynamic segmentation, RFM scoring, win-back sequences, and promotion prep." },
              { icon: Shield, title: "Lead Acquisition", desc: "Landing page builder, lead source tracking, automated nurture sequences, and social media hub." },
              { icon: Megaphone, title: "Referral System", desc: "Trackable links, auto-credit rewards, leaderboard — turn your students into your best marketers." },
            ].map((feature) => (
              <div key={feature.title} className="rounded-xl border border-[#2a2a4a] bg-[#1a1a2e] p-6">
                <feature.icon className="h-8 w-8 text-[#c53030]" />
                <h3 className="mt-4 text-lg font-semibold">{feature.title}</h3>
                <p className="mt-2 text-sm text-[#a0aec0]">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Onboarding */}
      <section className="border-t border-[#2a2a4a] py-20">
        <div className="mx-auto max-w-5xl px-6 text-center">
          <h2 className="text-3xl font-bold">Get started in minutes</h2>
          <p className="mt-3 text-[#a0aec0]">We make migration easy — no false promises of one-click magic.</p>
          <div className="mt-12 grid gap-6 text-left md:grid-cols-3">
            <div className="rounded-xl border border-[#2a2a4a] bg-[#1a1a2e] p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#c53030]/10 text-lg font-bold text-[#c53030]">1</div>
              <h3 className="mt-4 font-semibold">Self-Service Import</h3>
              <p className="mt-2 text-sm text-[#a0aec0]">Free — CSV template provided. You map and upload.</p>
            </div>
            <div className="rounded-xl border border-[#2a2a4a] bg-[#1a1a2e] p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#c53030]/10 text-lg font-bold text-[#c53030]">2</div>
              <h3 className="mt-4 font-semibold">Guided Setup</h3>
              <p className="mt-2 text-sm text-[#a0aec0]">$299 — 2 onboarding calls + configuration help.</p>
            </div>
            <div className="rounded-xl border border-[#2a2a4a] bg-[#1a1a2e] p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#c53030]/10 text-lg font-bold text-[#c53030]">3</div>
              <h3 className="mt-4 font-semibold">White Glove</h3>
              <p className="mt-2 text-sm text-[#a0aec0]">$599 — Full setup + hand-imported data + 30 days priority support.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-[#2a2a4a] py-20">
        <div className="mx-auto max-w-3xl px-6 text-center">
          <h2 className="text-3xl font-bold">Ready to stop getting squeezed by other platforms?</h2>
          <p className="mt-4 text-lg text-[#a0aec0]">
            $100/month. Every feature. Unlimited students. No contract. Built by a martial artist.
          </p>
          <Link
            href="/login"
            className="mt-8 inline-flex items-center gap-2 rounded-lg bg-[#c53030] px-8 py-3 text-base font-semibold transition-colors hover:bg-[#9b2c2c]"
          >
            Start Free Trial <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#2a2a4a] py-8 text-center text-sm text-[#5a5a7a]">
        <p>&copy; 2026 Martial CRM. Built by a martial artist, for martial arts schools.</p>
      </footer>
    </div>
  );
}
