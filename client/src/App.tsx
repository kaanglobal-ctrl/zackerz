import { Switch, Route, Router } from "wouter";
import { useHashLocation } from "@/lib/hash-location";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/use-auth";
import { ThemeProvider } from "@/hooks/use-theme";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import Order from "@/pages/order";
import Membership from "@/pages/membership";
import Chapters from "@/pages/chapters";
import Events from "@/pages/events";
import Faq from "@/pages/faq";
import Apply from "@/pages/apply";
import Login from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import Checkout from "@/pages/checkout";
import Admin from "@/pages/admin";
import Perks from "@/pages/perks";
import Members from "@/pages/members";
import UniversePage from "@/pages/universe";
import ClubsPage from "@/pages/clubs";
import MemberProfile from "@/pages/member-profile";
import WorldMap from "@/pages/world-map";
import Feed from "@/pages/feed";
import MessagesPage from "@/pages/messages";
import Chat from "@/pages/chat";
import { MessageDockProvider, useMessageDock } from "@/hooks/use-message-dock";
import MessageDock from "@/components/message-dock";
import { useAuth } from "@/hooks/use-auth";
import LevelRoute from "@/components/level-route";

// Pushes the routed content to the right on desktop when the message dock is open.
function DockedShell({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { isOpen } = useMessageDock();
  const pad = user && isOpen;
  return (
    <div className={`transition-[padding] duration-300 ease-out ${pad ? "lg:pl-[380px]" : ""}`}>
      {children}
    </div>
  );
}

function AppRouter() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/order" component={Order} />
      <Route path="/membership" component={Membership} />
      <Route path="/chapters" component={Chapters} />
      <Route path="/events" component={Events} />
      <Route path="/faq" component={Faq} />
      <Route path="/apply" component={Apply} />
      <Route path="/login" component={Login} />
      <Route path="/dashboard"><LevelRoute><Dashboard /></LevelRoute></Route>
      <Route path="/checkout" component={Checkout} />
      <Route path="/admin"><LevelRoute><Admin /></LevelRoute></Route>
      <Route path="/admin/perks"><LevelRoute><Perks /></LevelRoute></Route>
      <Route path="/members"><LevelRoute><Members /></LevelRoute></Route>
      <Route path="/members/:id"><LevelRoute><MemberProfile /></LevelRoute></Route>
      <Route path="/universe"><LevelRoute><UniversePage /></LevelRoute></Route>
      <Route path="/clubs"><LevelRoute><ClubsPage /></LevelRoute></Route>
      <Route path="/network"><LevelRoute><WorldMap /></LevelRoute></Route>
      <Route path="/feed"><LevelRoute><Feed /></LevelRoute></Route>
      <Route path="/chat"><LevelRoute><Chat /></LevelRoute></Route>
      <Route path="/messages"><LevelRoute><MessagesPage /></LevelRoute></Route>
      <Route path="/messages/:partnerId"><LevelRoute><MessagesPage /></LevelRoute></Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <MessageDockProvider>
            <TooltipProvider>
              <Toaster />
              <Router hook={useHashLocation}>
                <DockedShell>
                  <AppRouter />
                </DockedShell>
                <MessageDock />
              </Router>
            </TooltipProvider>
          </MessageDockProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
