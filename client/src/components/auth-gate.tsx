import { Redirect, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { setRedirectPath } from "@/lib/session";

const LOGIN_PATH = "/login";

/**
 * Top-level gate: the whole SPA is private. Any route other than the login page
 * requires an authenticated in-memory session. Unauthenticated visitors — including
 * deep links like /#/clubs/123 — are bounced to /login, and their intended path is
 * stashed so the login page can send them back after signing in.
 */
export default function AuthGate({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { isAuthenticated, isLoading } = useAuth();

  // The login page must always be reachable when logged out.
  if (location === LOGIN_PATH) return <>{children}</>;

  if (isLoading) {
    return (
      <div className="flex h-[100svh] w-full items-center justify-center bg-[#05060a] text-sm text-muted-foreground">
        Checking access…
      </div>
    );
  }

  if (!isAuthenticated) {
    setRedirectPath(location);
    return <Redirect to={LOGIN_PATH} />;
  }

  return <>{children}</>;
}
