import { lazy, Suspense, useEffect, useRef } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import PublicLayout from "@/components/public-layout";
import { VALUES } from "@/lib/values";
import { Shield, Mountain, Users, BookOpen, ArrowRight, Quote as QuoteIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const GlobeHero = lazy(() => import("@/components/globe-hero"));

const PILLARS = [
  { icon: Shield, title: "Honor", body: "The first measure of a human. We hold the line when it costs, and keep our word as bond. Without honor, the organisation is just a club." },
  { icon: Mountain, title: "Discipline", body: "Mastery over years, not weekends. We forge strength through ordeal — physical, mental, spiritual — never through comfort." },
  { icon: Users, title: "Organisation", body: "Real bonds, made in person. Local chapters that hold each other accountable to a higher standard than the world demands." },
  { icon: BookOpen, title: "Independence", body: "We pass on tools, contacts, and knowledge that make each human more sovereign — in capital, mind, and body." },
];

const STATS = [
  { value: "200+", label: "Active members" },
  { value: "40+", label: "Countries" },
  { value: "11", label: "Chapters" },
  { value: "~5%", label: "Acceptance rate" },
];

type Tier = { id: string; name: string; priceYearly: number; currency: string };

export default function Order() {
  const { data: chapterData } = useQuery<{ chapters: { id: number; city: string; country: string }[] }>({
    queryKey: ["/api/chapters"],
  });
  const { data: eventData } = useQuery<{ events: { id: number; title: string; date: string; location: string }[] }>({
    queryKey: ["/api/events"],
  });
  const { data: tierData } = useQuery<{ tiers: Tier[] }>({ queryKey: ["/api/tiers"] });

  const chapters = chapterData?.chapters?.slice(0, 6) ?? [];
  const events = (eventData?.events ?? [])
    .slice()
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 3);
  const tiers = tierData?.tiers ?? [];

  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const ctx = gsap.context(() => {
      if (prefersReduced) return;

      // Hero globe parallax: drift up & fade as you scroll past the hero
      gsap.to(".globe-stage", {
        y: -80,
        opacity: 0.15,
        scale: 0.92,
        ease: "none",
        scrollTrigger: {
          trigger: ".hero-section",
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });

      // Hero copy lifts slightly
      gsap.to(".hero-copy", {
        y: -40,
        opacity: 0.6,
        ease: "none",
        scrollTrigger: {
          trigger: ".hero-section",
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });

      // Section headers reveal
      gsap.utils.toArray<HTMLElement>(".reveal").forEach((el) => {
        gsap.from(el, {
          opacity: 0,
          y: 28,
          duration: 0.9,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 85%" },
        });
      });

      // Pillar cards staggered reveal
      gsap.from(".pillar-card", {
        opacity: 0,
        y: 36,
        duration: 0.8,
        ease: "power3.out",
        stagger: 0.12,
        scrollTrigger: { trigger: ".pillars-grid", start: "top 80%" },
      });

      // Stat count-up
      gsap.utils.toArray<HTMLElement>(".stat-value").forEach((el) => {
        const raw = el.dataset.value ?? el.textContent ?? "";
        const numMatch = String(raw).match(/[\d.]+/);
        if (!numMatch) return;
        const target = parseFloat(numMatch[0]);
        const suffix = String(raw).slice(numMatch.index! + numMatch[0].length);
        const prefix = String(raw).slice(0, numMatch.index);
        const obj = { v: 0 };
        gsap.to(obj, {
          v: target,
          duration: 1.4,
          ease: "power2.out",
          scrollTrigger: { trigger: el, start: "top 90%" },
          onUpdate: () => {
            const n = Number.isInteger(target) ? Math.round(obj.v) : obj.v.toFixed(0);
            el.textContent = `${prefix}${n}${suffix}`;
          },
        });
      });
    }, root);

    return () => ctx.revert();
  }, [chapters.length, events.length, tiers.length]);

  return (
    <PublicLayout>
    <div ref={rootRef}>
      {/* Globe hero */}
      <section className="hero-section relative overflow-hidden border-b border-border paper-grain min-h-[70svh]">
        <div className="globe-stage absolute inset-0 z-0 flex items-center justify-center" aria-hidden>
          <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse at center, rgba(10,10,12,0) 0%, rgba(10,10,12,0.45) 70%)" }} />
          <div className="h-[380px] w-full max-w-2xl sm:h-[460px]">
            <Suspense fallback={null}>
              <GlobeHero chapters={chapters} />
            </Suspense>
          </div>
        </div>
        <div className="hero-copy relative z-10 mx-auto max-w-3xl px-4 py-20 text-center sm:px-6 sm:py-28">
          <p className="mb-4 text-xs font-medium uppercase tracking-[0.3em] text-primary">The Order</p>
          <h1 className="font-display text-5xl leading-tight text-balance sm:text-6xl">
            Values that built empires, run for the humans building the next ones.
          </h1>
          <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
            ZACKERZ is not for everyone. It is for humans with at least five years of mastery
            in their field, who bring something real to the circle. This is not a place to
            figure yourself out.
          </p>
        </div>
      </section>

      {/* Stats band */}
      <section className="border-b border-border bg-card">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
            {STATS.map((s) => (
              <div key={s.label} className="text-center">
                <div className="stat-value font-display text-4xl text-primary sm:text-5xl" data-value={s.value}>{s.value}</div>
                <div className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* The Fifteen Standards */}
      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="reveal mb-12 max-w-2xl">
            <p className="mb-3 text-xs font-medium uppercase tracking-[0.2em] text-primary">The Fifteen Standards</p>
            <h2 className="font-display text-4xl text-balance sm:text-5xl">
              Fifteen values. One standard.
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              The code every member lives by — not slogans, but the standard we hold each other to.
            </p>
          </div>
          <ol className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
            {VALUES.map((v) => (
              <li
                key={v.num}
                className="flex gap-4 bg-card p-6 transition-colors hover:bg-surface-alt"
                data-testid={`value-card-${v.num}`}
              >
                <span className="font-display text-2xl leading-none text-primary/70">{v.num}</span>
                <div>
                  <h3 className="font-display text-xl">{v.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{v.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Quote band */}
      <section className="heritage-navy">
        <div className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6">
          <QuoteIcon className="mx-auto mb-6 h-8 w-8 text-secondary/60" />
          <p className="font-display text-3xl leading-snug text-balance sm:text-4xl text-secondary">
            "This is not a networking or business group. Not a self-improvement course.
            Not another online community. It is an organisation built around shared values."
          </p>
        </div>
      </section>

      {/* The Four Pillars */}
      <section className="bg-card border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="reveal mb-10 max-w-2xl">
            <p className="mb-3 text-xs font-medium uppercase tracking-[0.2em] text-primary">The Four Pillars</p>
            <h2 className="font-display text-4xl text-balance sm:text-5xl">What holds it all together.</h2>
          </div>
          <div className="pillars-grid grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PILLARS.map((p) => (
              <div key={p.title} className="pillar-card border border-border bg-background p-7 rounded-lg">
                <p.icon className="mb-4 h-8 w-8 text-primary" />
                <h2 className="font-display text-2xl">{p.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{p.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Progression */}
      <section className="bg-card border-b border-border">
        <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
          <h2 className="font-display text-3xl text-balance">The Zackerz Progression</h2>
          <p className="mt-3 text-muted-foreground">A path of inner transformation — three ranks that lead you from strength to sovereignty.</p>
          <ol className="mt-8 space-y-6">
            {[
              { n: "I", t: "Aspirant", d: "You enter the circle. Tested in alignment, not wealth. You observe, you contribute, you prove." },
              { n: "II", t: "Member", d: "Full member. The Favor of Honor is granted. You open or join a local chapter and take on mentees." },
              { n: "III", t: "Sovereign", d: "You hold position. You mentor across chapters, lead expeditions, and shape the direction of the Order." },
            ].map((r) => (
              <li key={r.n} className="flex gap-5">
                <span className="font-display text-3xl text-primary">{r.n}</span>
                <div>
                  <h3 className="font-display text-xl">{r.t}</h3>
                  <p className="text-sm text-muted-foreground">{r.d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Membership tiers */}
      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="reveal mb-12 max-w-2xl">
            <p className="mb-3 text-xs font-medium uppercase tracking-[0.2em] text-primary">Membership</p>
            <h2 className="font-display text-4xl text-balance sm:text-5xl">You're not buying perks.</h2>
            <p className="mt-4 text-lg text-muted-foreground">
              You're gaining position, power, and purpose. Four tiers, each a yearly commitment.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {tiers.map((tier, i) => (
              <Card
                key={tier.id}
                className={`relative border-card-border p-7 ${tier.id === "executive" ? "ring-2 ring-primary" : "bg-card"}`}
              >
                {tier.id === "executive" && (
                  <span className="absolute -top-3 left-6 rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground">
                    Most chosen
                  </span>
                )}
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Tier {i + 1}</p>
                <h3 className="mt-1 font-display text-2xl leading-tight">{tier.name}</h3>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="font-display text-4xl text-primary">{tier.currency}{tier.priceYearly.toLocaleString()}</span>
                  <span className="text-sm text-muted-foreground">/ year</span>
                </div>
                <ul className="mt-6 space-y-2.5 text-sm">
                  <li className="flex items-start gap-2"><span className="text-primary">•</span> {tier.id === "prospect" ? "Entry to the community & library" : tier.id === "mindset" ? "Coaching & full network access" : tier.id === "executive" ? "Full organisation access & training" : "Founder access & Founders' Circle"}</li>
                </ul>
                <Link href="/membership">
                  <Button className="mt-7 w-full" variant={tier.id === "executive" ? "default" : "outline"}>
                    Choose {tier.name}
                  </Button>
                </Link>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Chapters */}
      {chapters.length > 0 && (
        <section className="border-b border-border">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
              <div className="reveal max-w-2xl">
                <p className="mb-3 text-xs font-medium uppercase tracking-[0.2em] text-primary">Chapters</p>
                <h2 className="font-display text-4xl text-balance sm:text-5xl">Local power, global reach.</h2>
              </div>
              <Link href="/chapters">
                <Button variant="ghost" size="sm">
                  All chapters <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {chapters.map((c) => (
                <Card key={c.id} className="border-card-border bg-card p-5">
                  <div className="font-display text-2xl">{c.city}</div>
                  <div className="text-sm text-muted-foreground">{c.country}</div>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Upcoming events */}
      {events.length > 0 && (
        <section className="border-b border-border bg-card">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
              <div className="reveal max-w-2xl">
                <p className="mb-3 text-xs font-medium uppercase tracking-[0.2em] text-primary">Upcoming</p>
                <h2 className="font-display text-4xl text-balance sm:text-5xl">Expeditions & gatherings.</h2>
              </div>
              <Link href="/events">
                <Button variant="ghost" size="sm">
                  All events <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
            <div className="space-y-4">
              {events.map((e) => (
                <Card key={e.id} className="flex flex-col gap-1 border-card-border p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="font-display text-xl">{e.title}</div>
                    <div className="text-sm text-muted-foreground">{e.location}</div>
                  </div>
                  <div className="text-sm text-muted-foreground sm:text-right">
                    {new Date(e.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Final CTA */}
      <section className="heritage-navy">
        <div className="mx-auto flex max-w-3xl flex-col items-center px-4 py-24 text-center sm:px-6">
          <div className="mb-8 w-24 stripe-rule" />
          <h2 className="font-display text-4xl text-balance sm:text-6xl text-secondary">
            All ethnicities. All faiths. One standard: <span className="italic">Honor.</span>
          </h2>
          <p className="mt-6 max-w-xl text-lg text-secondary/70">
            Each applicant is interviewed personally — not to assess wealth or fame, but
            alignment with our values. Historically, only around 5% are accepted.
          </p>
          <Link href="/apply">
            <Button size="lg" variant="secondary" className="mt-8">
              Begin your application
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>
    </div>
    </PublicLayout>
  );
}
