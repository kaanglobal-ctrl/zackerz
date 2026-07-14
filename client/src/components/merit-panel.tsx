import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Globe, Footprints, Check } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import {
  MERITS, type MeritSummary, type MeritAward, type MeritDef,
} from "@shared/merits";
import { useState, type FormEvent } from "react";
import LevelzChain from "@/components/levelz-chain";

type Member = { id: number; username: string | null; fullName: string | null };

function RouteCard({ label, points, total, icon: Icon, accent, barClass }: {
  label: string; points: number; total: number; icon: typeof Globe; accent: string; barClass: string;
}) {
  const pct = total > 0 ? Math.round((points / total) * 100) : 0;
  return (
    <div className="rounded-lg border border-border bg-card/50 p-4">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-muted-foreground">
          <Icon className={`h-3.5 w-3.5 ${accent}`} /> {label}
        </span>
        <span className="font-display text-lg">{points}</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border">
        <div className={`h-full ${barClass}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function AdminAwardForm() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [userId, setUserId] = useState("");
  const [meritKey, setMeritKey] = useState(MERITS[0].key);
  const [note, setNote] = useState("");

  const { data: membersData } = useQuery<{ members: Member[] }>({ queryKey: ["/api/members"] });
  const members = membersData?.members ?? [];

  const mutation = useMutation({
    mutationFn: async (data: Record<string, unknown>) => apiRequest("POST", "/api/merits/award", data),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/merits/me"] });
      await queryClient.invalidateQueries({ queryKey: ["/api/members"] });
      toast({ title: "Merit awarded", description: "The member's merit total updated." });
      setNote("");
    },
    onError: (e: Error) => toast({ title: "Could not award", description: e.message, variant: "destructive" }),
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    mutation.mutate({ userId: Number(userId), meritKey, note: note || undefined });
  };

  return (
    <div className="mt-6 rounded-lg border border-dashed border-border p-4">
      <p className="mb-3 text-xs uppercase tracking-wider text-muted-foreground">Admin — grant a merit</p>
      <form onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="m-member">Member</Label>
          <Select value={userId} onValueChange={setUserId}>
            <SelectTrigger id="m-member"><SelectValue placeholder="Select member" /></SelectTrigger>
            <SelectContent>
              {members.map((m) => (
                <SelectItem key={m.id} value={String(m.id)}>
                  {m.fullName || m.username || `#${m.id}`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="m-merit">Merit</Label>
          <Select value={meritKey} onValueChange={setMeritKey}>
            <SelectTrigger id="m-merit"><SelectValue /></SelectTrigger>
            <SelectContent>
              {MERITS.map((m) => (
                <SelectItem key={m.key} value={m.key}>{m.title} (+{m.points})</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="m-note">Note (optional)</Label>
          <Textarea id="m-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Reason for the grant…" />
        </div>
        <div className="sm:col-span-2">
          <Button type="submit" disabled={mutation.isPending || !userId}>
            {mutation.isPending ? "Awarding…" : "Grant merit"}
          </Button>
        </div>
      </form>
    </div>
  );
}

function groupByCategory(defs: MeritDef[]): Record<string, MeritDef[]> {
  const grouped: Record<string, MeritDef[]> = {};
  defs.forEach((d) => {
    grouped[d.category] = grouped[d.category] || [];
    grouped[d.category].push(d);
  });
  return grouped;
}

export default function MeritPanel() {
  const { user } = useAuth();
  const { data: summary, isLoading } = useQuery<MeritSummary>({ queryKey: ["/api/merits/me"] });
  const [showLedger, setShowLedger] = useState(false);

  if (isLoading || !summary) {
    return (
      <Card className="border-border">
        <CardHeader><CardTitle className="font-display text-xl">LEVELZ</CardTitle></CardHeader>
        <CardContent><p className="text-muted-foreground">Loading merits…</p></CardContent>
      </Card>
    );
  }

  const earnedAwards = new Map<string, MeritAward[]>();
  summary.awards.forEach((a: MeritAward) => {
    const list = earnedAwards.get(a.meritKey) ?? [];
    list.push(a);
    earnedAwards.set(a.meritKey, list);
  });

  const categories = groupByCategory(MERITS);

  return (
    <Card className="border-border">
      <CardHeader>
        <p className="mb-1 font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground">
          merit chain of the order
        </p>
        <CardTitle className="font-display text-2xl tracking-wide">LEVELZ</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex flex-wrap items-baseline gap-3">
          <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            your zackerz level
          </span>
          <span className="font-display text-3xl" style={{ color: "#5C8374" }}>{summary.total}</span>
          {summary.nextRank && (
            <span className="ml-auto font-mono text-xs text-muted-foreground">
              {summary.nextRank.min - summary.total} to {summary.nextRank.name}
            </span>
          )}
        </div>

        {/* Route split */}
        <div className="grid gap-3 sm:grid-cols-2">
          <RouteCard label="Virtual route" points={summary.virtual} total={summary.total} icon={Globe} accent="text-sky-500" barClass="bg-sky-500" />
          <RouteCard label="Real route" points={summary.real} total={summary.total} icon={Footprints} accent="text-amber-500" barClass="bg-amber-500" />
        </div>

        {/* Rank chain */}
        <LevelzChain total={summary.total} />

        {/* Merit ledger */}
        <button
          type="button"
          onClick={() => setShowLedger((s) => !s)}
          className="w-full border-t border-border pt-4 text-left font-mono text-xs uppercase tracking-wider text-muted-foreground hover:text-foreground"
        >
          {showLedger ? "hide the merit ledger" : "view the merit ledger"}
        </button>

        {showLedger && (
          <div className="space-y-6">
            {Object.entries(categories).map(([category, defs]) => (
              <div key={category}>
                <p className="mb-2 font-mono text-xs uppercase tracking-wider text-muted-foreground">{category}</p>
                <div className="space-y-0">
                  {defs.map((def) => {
                    const awards = earnedAwards.get(def.key) ?? [];
                    const done = awards.length > 0;
                    const pointsEarned = awards.reduce((s, a) => s + a.points, 0);
                    return (
                      <div
                        key={def.key}
                        className="flex items-center justify-between gap-3 border-b border-border/60 py-2 last:border-none"
                      >
                        <span className={`flex items-center gap-1.5 text-sm ${done ? "text-foreground" : "text-muted-foreground"}`}>
                          {done && <Check className="h-3.5 w-3.5 shrink-0" style={{ color: "#5C8374" }} />}
                          {def.title}
                          {def.repeatable && awards.length > 1 ? ` ×${awards.length}` : ""}
                        </span>
                        <span
                          className="whitespace-nowrap font-mono text-sm font-medium"
                          style={{ color: done ? "#5C8374" : undefined }}
                        >
                          {done ? `+${pointsEarned}` : def.points}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {user?.role === "admin" && <AdminAwardForm />}
      </CardContent>
    </Card>
  );
}
