import { Link, useLocation } from "wouter";
import { useState } from "react";
import { Menu, X, Sun, Moon, MessagesSquare } from "lucide-react";
import Logo from "./logo";
import { useAuth } from "@/hooks/use-auth";
import { useTheme } from "@/hooks/use-theme";
import { useMessageDock } from "@/hooks/use-message-dock";
import { Button } from "@/components/ui/button";
import FlightDeckButton from "./flight-deck-button";

const PUBLIC_NAV = [
  { label: "Order", href: "/order" },
  { label: "Membership", href: "/membership" },
  { label: "Chapters", href: "/chapters" },
  { label: "Events", href: "/events" },
  { label: "Apply", href: "/apply" },
];

const MEMBER_NAV = [
  { label: "Feed", href: "/feed" },
  { label: "Members", href: "/members" },
  { label: "Network", href: "/network" },
  { label: "Chapters", href: "/chapters" },
  { label: "Events", href: "/events" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [location] = useLocation();
  const { isAuthenticated, user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const { isOpen, toggleDock } = useMessageDock();
  const nav = isAuthenticated ? MEMBER_NAV : PUBLIC_NAV;

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo size={34} />

        <nav className="hidden items-center gap-1 md:flex">
          {nav.map((item) => {
            const active = location === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-md px-3 py-2 text-sm transition-colors hover:text-primary ${
                  active ? "text-primary" : "text-foreground/70"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {isAuthenticated && (
            <button
              onClick={toggleDock}
              className={`relative rounded-md p-2 transition-colors hover:text-primary ${isOpen ? "text-primary" : "text-foreground/70"}`}
              aria-label="Toggle messages"
              data-testid="button-messages-dock"
            >
              <MessagesSquare size={18} />
            </button>
          )}
          <button
            onClick={toggle}
            className="rounded-md p-2 text-foreground/70 transition-colors hover:text-primary"
            aria-label="Toggle theme"
            data-testid="button-theme-toggle"
          >
            {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
          </button>
          {isAuthenticated ? (
            <>
              <FlightDeckButton />
              {user?.role === "admin" && (
                <Link href="/admin">
                  <Button variant="ghost" size="sm">
                    Admin
                  </Button>
                </Link>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => logout()}
                data-testid="button-logout"
              >
                Sign out
              </Button>
            </>
          ) : (
            <>
              <Link href="/login">
                <Button variant="ghost" size="sm" data-testid="button-login">
                  Sign in
                </Button>
              </Link>
              <Link href="/apply">
                <Button size="sm" data-testid="button-apply-nav">
                  Apply
                </Button>
              </Link>
            </>
          )}
        </div>

        <button
          className="rounded-md p-2 md:hidden"
          onClick={() => setOpen((o) => !o)}
          aria-label="Menu"
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {open && (
        <div className="border-t border-border bg-background md:hidden">
          <nav className="mx-auto flex max-w-6xl flex-col px-4 py-3">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-md px-3 py-3 text-sm text-foreground/80 hover:bg-accent"
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-2 flex flex-col gap-2 border-t border-border pt-3">
              <button
                onClick={() => toggle()}
                className="flex items-center gap-2 rounded-md px-3 py-3 text-sm text-foreground/80 hover:bg-accent"
                aria-label="Toggle theme"
              >
                {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
                {theme === "light" ? "Dark mode" : "Light mode"}
              </button>
              {isAuthenticated ? (
                <>
                  <FlightDeckButton fullWidth onNavigate={() => setOpen(false)} />
                  <Button variant="ghost" className="w-full" onClick={() => { setOpen(false); logout(); }}>
                    Sign out
                  </Button>
                </>
              ) : (
                <>
                  <Link href="/login" onClick={() => setOpen(false)}>
                    <Button variant="outline" className="w-full">Sign in</Button>
                  </Link>
                  <Link href="/apply" onClick={() => setOpen(false)}>
                    <Button className="w-full">Apply</Button>
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
