import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import Navbar from "@/components/navbar";
import Footer from "@/components/footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Send, Globe } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const GLOBAL_SLUG = "global";

type Channel = {
  id: string;
  slug: string;
  name: string;
  type: string;
  isGlobal: boolean;
  createdBy: string | null;
  createdAt: string;
};

type ChatMessage = {
  id: string;
  channelId: string;
  senderId: number;
  kind: string;
  body: string | null;
  createdAt: string;
  authorName: string;
  authorFullName: string | null;
};

function timeShort(iso: string) {
  return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export default function Chat() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const queryKey = ["/api/channels", GLOBAL_SLUG, "messages"];
  const { data } = useQuery<{ channel: Channel; messages: ChatMessage[] }>({
    queryKey,
    refetchInterval: 5000,
  });

  const channel = data?.channel;
  const messages = data?.messages ?? [];

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages.length]);

  const send = useMutation({
    mutationFn: async (body: string) =>
      (await apiRequest("POST", `/api/channels/${GLOBAL_SLUG}/messages`, { body })).json(),
    onSuccess: () => {
      setDraft("");
      queryClient.invalidateQueries({ queryKey });
    },
    onError: (e) => toast({ title: "Could not send", description: e instanceof Error ? e.message : "", variant: "destructive" }),
  });

  const onSend = () => {
    const body = draft.trim();
    if (!body || send.isPending) return;
    send.mutate(body);
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
          <div className="mb-6 flex items-center gap-3">
            <Globe className="h-7 w-7 text-primary" />
            <div>
              <h1 className="font-display text-3xl leading-tight sm:text-4xl">{channel?.name ?? "ZACKERZ Chat"}</h1>
              <p className="text-sm text-muted-foreground">The global channel — every member can post.</p>
            </div>
          </div>

          <div className="flex h-[70vh] flex-col overflow-hidden rounded-lg border border-border">
            <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-4" data-testid="container-global-chat">
              {messages.length === 0 ? (
                <p className="mt-4 text-center text-sm text-muted-foreground">No messages yet. Be the first to say something.</p>
              ) : (
                messages.map((m) => {
                  const mine = m.senderId === user?.id;
                  return (
                    <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                      <div className={`flex max-w-[80%] gap-2 ${mine ? "flex-row-reverse" : "flex-row"}`}>
                        {!mine && (
                          <Avatar className="mt-0.5 h-8 w-8 shrink-0">
                            <AvatarFallback className="bg-muted text-[11px] text-foreground">
                              {(m.authorName || "?").slice(0, 2).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                        )}
                        <div className={`rounded-2xl px-3.5 py-2 text-sm ${mine ? "bg-muted text-foreground ring-1 ring-border" : "bg-accent text-accent-foreground"}`} data-testid={`text-global-message-${m.id}`}>
                          {!mine && (
                            <p className="mb-0.5 text-[11px] font-medium text-muted-foreground">
                              {m.authorFullName || m.authorName}
                            </p>
                          )}
                          {m.body && <p className="whitespace-pre-wrap break-words">{m.body}</p>}
                          <p className="mt-1 text-[10px] text-muted-foreground">{timeShort(m.createdAt)}</p>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="border-t border-border p-3">
              <div className="flex gap-2">
                <Input
                  placeholder="Message ZACKERZ Chat…"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") onSend(); }}
                  data-testid="input-global-message"
                />
                <Button onClick={onSend} disabled={!draft.trim() || send.isPending} variant="outline" data-testid="button-send-global">
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
