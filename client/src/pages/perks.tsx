import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import Navbar from "@/components/navbar";
import Footer from "@/components/footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Gauge, ShieldCheck, Award, ExternalLink } from "lucide-react";

// Levels 1–5 for the quota-by-Level visual.
type MemberLevel = 1 | 2 | 3 | 4 | 5;

type PerkMeter = {
  key: string; name: string; unit: string | null;
  used: number; limit: number; estCostCents: number; activeMembers: number;
};
type QuotaByLevelRow = {
  key: string; name: string; unit: string | null;
  quotas: { level: MemberLevel; quota: number | null }[];
};
type UsageCostsResponse = {
  mock: true; meters: PerkMeter[]; totalEstCostCents: number; quotaByLevel: QuotaByLevelRow[];
};

type ProvisioningRow = {
  key: string; name: string; category: string;
  active: number; pending: number; revoked: number; total: number;
};
type ProvisioningResponse = { mock: true; members: number; rows: ProvisioningRow[] };

type CredentialRow = {
  id: string; memberId: number; memberName: string; credentialType: string;
  credentialUrl: string | null; credentialId: string | null;
  status: "issued" | "revoked" | "pending"; issuedAt: string;
};
type CredentialsResponse = { mock: true; credentials: CredentialRow[] };

function usd(cents: number): string {
  return `$${(cents / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
function compact(n: number): string {
  return n >= 1000 ? n.toLocaleString() : String(n);
}

const MOCK_NOTE =
  "V1 scaffold — figures are mock data from the seed config. Live counters, cost logging and real provisioning arrive in V2.";

// ---------- Usage & Costs ----------
function UsagePanel() {
  const { data, isLoading } = useQuery<UsageCostsResponse>({
    queryKey: ["/api/perks/usage"],
    queryFn: async () => (await apiRequest("GET", "/api/perks/usage")).json(),
  });

  if (isLoading || !data) return <p className="text-muted-foreground">Loading usage…</p>;

  return (
    <div className="space-y-8">
      <Card className="border-border">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="font-display text-xl">Metered usage</CardTitle>
          <span className="text-sm text-muted-foreground">
            Est. monthly spend <span className="font-display text-foreground">{usd(data.totalEstCostCents)}</span>
          </span>
        </CardHeader>
        <CardContent className="space-y-5">
          {data.meters.map((m) => {
            const pct = m.limit > 0 ? Math.min(100, Math.round((m.used / m.limit) * 100)) : 0;
            const hot = pct >= 80;
            return (
              <div key={m.key}>
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                  <span className="font-medium">{m.name}</span>
                  <span className="text-muted-foreground">
                    {compact(m.used)} / {compact(m.limit)} {m.unit} · {m.activeMembers} active · {usd(m.estCostCents)}
                  </span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-border">
                  <div
                    className={`h-full ${hot ? "bg-destructive" : "bg-primary"}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card className="border-border">
        <CardHeader>
          <CardTitle className="font-display text-xl">Quota by Level</CardTitle>
          <p className="text-sm text-muted-foreground">
            Per-member allowance per quota period. Higher Levels unlock higher caps.
          </p>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Perk</TableHead>
                {[1, 2, 3, 4, 5].map((l) => (
                  <TableHead key={l} className="text-right">Level {l}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.quotaByLevel.map((row) => (
                <TableRow key={row.key}>
                  <TableCell className="font-medium">
                    {row.name}
                    {row.unit && <span className="ml-1 text-xs text-muted-foreground">({row.unit})</span>}
                  </TableCell>
                  {row.quotas.map((q) => (
                    <TableCell key={q.level} className="text-right tabular-nums">
                      {q.quota == null ? "—" : compact(q.quota)}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

// ---------- Provisioning ----------
function statusBadge(kind: "active" | "pending" | "revoked", count: number) {
  const variant = kind === "active" ? "default" : kind === "pending" ? "secondary" : "destructive";
  return <Badge variant={variant}>{count} {kind}</Badge>;
}

function ProvisioningPanel() {
  const { data, isLoading } = useQuery<ProvisioningResponse>({
    queryKey: ["/api/perks/provisioning"],
    queryFn: async () => (await apiRequest("GET", "/api/perks/provisioning")).json(),
  });

  if (isLoading || !data) return <p className="text-muted-foreground">Loading provisioning…</p>;

  return (
    <Card className="border-border">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="font-display text-xl">Seat & external provisioning</CardTitle>
        <span className="text-sm text-muted-foreground">{data.members} members</span>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Perk</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Controls</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.rows.map((r) => (
              <TableRow key={r.key}>
                <TableCell className="font-medium">{r.name}</TableCell>
                <TableCell className="capitalize text-muted-foreground">{r.category}</TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1.5">
                    {statusBadge("active", r.active)}
                    {statusBadge("pending", r.pending)}
                    {statusBadge("revoked", r.revoked)}
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  {/* Mutations are stubbed in V1 (server returns 501). */}
                  <Button size="sm" variant="outline" disabled>Provision</Button>
                  <Button size="sm" variant="ghost" disabled className="ml-2">Revoke</Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

// ---------- Credentials ----------
function CredentialsPanel() {
  const { data, isLoading } = useQuery<CredentialsResponse>({
    queryKey: ["/api/perks/credentials"],
    queryFn: async () => (await apiRequest("GET", "/api/perks/credentials")).json(),
  });

  if (isLoading || !data) return <p className="text-muted-foreground">Loading credentials…</p>;

  return (
    <Card className="border-border">
      <CardHeader>
        <CardTitle className="font-display text-xl">Issued credentials</CardTitle>
        <p className="text-sm text-muted-foreground">
          Merit badges and Levels minted as portable verifiable credentials.
        </p>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        {data.credentials.length === 0 ? (
          <p className="text-muted-foreground">No credentials issued yet.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead>Credential</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Issued</TableHead>
                <TableHead className="text-right">Verify</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.credentials.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium">{c.memberName}</TableCell>
                  <TableCell>{c.credentialType}</TableCell>
                  <TableCell>
                    <Badge variant={c.status === "issued" ? "default" : c.status === "pending" ? "secondary" : "destructive"} className="capitalize">
                      {c.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{new Date(c.issuedAt).toLocaleDateString()}</TableCell>
                  <TableCell className="text-right">
                    {c.credentialUrl ? (
                      <a
                        href={c.credentialUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-primary hover:underline"
                      >
                        Verify <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

export default function Perks() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <h1 className="font-display text-4xl">Perks control</h1>
          <p className="mt-1 text-muted-foreground">
            Provision, monitor and cost-control the member value program.
          </p>
          <p className="mt-2 rounded-md border border-dashed border-border px-3 py-2 text-xs text-muted-foreground">
            {MOCK_NOTE}
          </p>

          <Tabs defaultValue="usage" className="mt-8">
            <TabsList>
              <TabsTrigger value="usage"><Gauge className="mr-1.5 h-4 w-4" /> Usage &amp; Costs</TabsTrigger>
              <TabsTrigger value="provisioning"><ShieldCheck className="mr-1.5 h-4 w-4" /> Provisioning</TabsTrigger>
              <TabsTrigger value="credentials"><Award className="mr-1.5 h-4 w-4" /> Credentials</TabsTrigger>
            </TabsList>
            <TabsContent value="usage" className="mt-6"><UsagePanel /></TabsContent>
            <TabsContent value="provisioning" className="mt-6"><ProvisioningPanel /></TabsContent>
            <TabsContent value="credentials" className="mt-6"><CredentialsPanel /></TabsContent>
          </Tabs>
        </div>
      </main>
      <Footer />
    </div>
  );
}
