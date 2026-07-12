import PublicLayout from "@/components/public-layout";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Calendar, MapPin, Compass, Users as UsersIcon } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

type EventItem = {
  id: number; title: string; description: string; date: string;
  location: string; type: string; capacity: number;
};

const TYPE_META: Record<string, { icon: typeof Compass; label: string }> = {
  expedition: { icon: Compass, label: "Expedition" },
  meeting: { icon: UsersIcon, label: "Meeting" },
  festival: { icon: UsersIcon, label: "Festival" },
  masterclass: { icon: UsersIcon, label: "Masterclass" },
};

export default function Events() {
  const { data, isLoading } = useQuery<{ events: EventItem[] }>({ queryKey: ["/api/events"] });
  const events = (data?.events ?? [])
    .slice()
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  return (
    <PublicLayout>
      <section className="border-b border-border paper-grain">
        <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
          <p className="mb-4 text-xs font-medium uppercase tracking-[0.3em] text-primary">Events</p>
          <h1 className="font-display text-5xl leading-tight text-balance sm:text-6xl">
            Tough experiences, stronger connections.
          </h1>
          <p className="mt-6 text-lg text-muted-foreground">
            From America to Australia, to Athos. The physical will make you stronger.
          </p>
        </div>
      </section>

      <section>
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          {isLoading ? (
            <p className="text-muted-foreground">Loading events…</p>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {events.map((e) => {
                const meta = TYPE_META[e.type] ?? TYPE_META.meeting;
                return (
                  <Card key={e.id} className="border-card-border bg-card p-6">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                        <meta.icon className="h-3 w-3" /> {meta.label}
                      </span>
                    </div>
                    <h2 className="mt-3 font-display text-2xl">{e.title}</h2>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{e.description}</p>
                    <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-border pt-4 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" />{new Date(e.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
                      <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />{e.location}</span>
                      <span className="flex items-center gap-1.5"><UsersIcon className="h-3.5 w-3.5" />{e.capacity} spots</span>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}

          <div className="mt-12 rounded-lg border border-dashed border-border bg-card/50 p-8 text-center">
            <p className="font-display text-2xl">Events are members-only.</p>
            <p className="mt-2 text-sm text-muted-foreground">Join the Order to RSVP to expeditions, masterclasses, and Zackerz Fests.</p>
            <Link href="/apply"><Button className="mt-5">Apply now</Button></Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
