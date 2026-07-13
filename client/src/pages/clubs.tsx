import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Redirect } from "wouter";
import Navbar from "@/components/navbar";
import CurtainIntro from "@/components/curtain-intro";
import Footer from "@/components/footer";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Crown } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

type Member = {
  id: number;
  username: string;
  fullName: string | null;
};

type Club = {
  id: string;
  name: string;
  blurb: string;
  subItems?: string[];
  /** Club Leader — a member role: the member designated to lead this club. */
  leaderId?: number;
};

const INITIAL_CLUBS: Club[] = [
  { id: "business", name: "BUSINESS CLUB", blurb: "Founders, operators and dealmakers building ventures together." },
  { id: "health", name: "HEALTH CLUB", blurb: "Longevity, performance and wellbeing.", subItems: ["OFF-GRID"] },
  { id: "nomads", name: "NOMADS CLUB", blurb: "Location-independent members roaming the world." },
  { id: "kids-family", name: "KIDS+FAMILY'S CLUB", blurb: "Family life, parenting and next-generation ZACKERS." },
  { id: "party", name: "PARTY CLUB", blurb: "Gatherings, nightlife and celebrations across chapters." },
  { id: "consumer-producer", name: "CONSUMER TO PRODUCER", blurb: "From consuming to creating — makers and builders." },
];

export default function ClubsPage() {
  const { isAuthenticated, isLoading } = useAuth();
  const { data } = useQuery<{ members: Member[] }>({ queryKey: ["/api/members"] });
  const [clubs, setClubs] = useState<Club[]>(INITIAL_CLUBS);

  if (isLoading) {
    return (
      <div className="flex h-[100svh] w-full items-center justify-center bg-[#05060a] text-sm text-muted-foreground">
        Loading clubs…
      </div>
    );
  }
  if (!isAuthenticated) return <Redirect to="/login" />;

  const members = data?.members ?? [];
  const memberName = (m: Member) => m.fullName || m.username;
  const leaderOf = (club: Club) => members.find((m) => m.id === club.leaderId);

  const setLeader = (clubId: string, leaderId: number | undefined) =>
    setClubs((prev) => prev.map((c) => (c.id === clubId ? { ...c, leaderId } : c)));

  return (
    <div className="flex min-h-[100svh] flex-col bg-[#05060a] text-[#e8e2d6]">
      <CurtainIntro label="Clubs" />
      <Navbar />
      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="mb-8">
            <h1 className="font-display text-4xl text-[#e8c56a] sm:text-5xl">Clubs</h1>
            <p className="mt-2 text-[#e8e2d6]/70">
              Every club can have a Club Leader — a member designated to lead it.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {clubs.map((club) => {
              const leader = leaderOf(club);
              return (
                <Card
                  key={club.id}
                  className="border-[#5a4a32]/50 bg-[#0b0d14]/80"
                  data-testid={`club-${club.id}`}
                >
                  <CardContent className="p-5">
                    <h2 className="font-display text-xl tracking-[0.06em] text-[#e8c56a]">
                      {club.name}
                    </h2>
                    <p className="mt-1 text-sm text-[#e8e2d6]/70">{club.blurb}</p>

                    {club.subItems && (
                      <ul className="mt-3 space-y-1">
                        {club.subItems.map((sub) => (
                          <li
                            key={sub}
                            className="inline-flex items-center rounded-md border border-[#5a4a32]/60 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#e8c56a]/90"
                          >
                            {sub}
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="mt-4 border-t border-[#5a4a32]/40 pt-4">
                      <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#d4a84b]">
                        <Crown size={13} /> Club Leader
                      </div>
                      {leader ? (
                        <div className="mb-3 flex items-center gap-2">
                          <Avatar className="h-7 w-7">
                            <AvatarFallback className="bg-[#d4a84b]/15 text-[11px] text-[#e8c56a]">
                              {memberName(leader).slice(0, 2).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-sm text-[#e8e2d6]">{memberName(leader)}</span>
                        </div>
                      ) : (
                        <p className="mb-3 text-sm text-[#e8e2d6]/50">No leader yet</p>
                      )}

                      <Select
                        value={club.leaderId != null ? String(club.leaderId) : "none"}
                        onValueChange={(v) =>
                          setLeader(club.id, v === "none" ? undefined : Number(v))
                        }
                      >
                        <SelectTrigger
                          className="h-8 border-[#5a4a32]/60 bg-transparent text-xs text-[#e8e2d6]"
                          data-testid={`club-leader-select-${club.id}`}
                        >
                          <SelectValue placeholder="Assign a leader" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">No leader</SelectItem>
                          {members.map((m) => (
                            <SelectItem key={m.id} value={String(m.id)}>
                              {memberName(m)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
