import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Portal from "./pages/Portal";
import Privacy from "./pages/Privacy";
import VerifyConversation from "./pages/VerifyConversation";
import VerifyDocument from "./pages/VerifyDocument";
import VerifyReportCard from "./pages/VerifyReportCard";
import SystemMaintenanceGate from "./components/SystemMaintenanceGate";

function Router() {
  // make sure to consider if you need authentication for certain routes
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      <Route path={"/verificar-conversa"} component={VerifyConversation} />
      <Route path={"/verificar-documento"} component={VerifyDocument} />
      <Route path={"/verificar-boletim"} component={VerifyReportCard} />
      <Route path={"/privacidade"} component={Privacy} />
      <Route path={"/login"} component={Login} />
      <Route path={"/portal/secretaria/*"} component={Portal} />
      <Route path={"/portal/secretaria"} component={Portal} />
      <Route path={"/portal/*"} component={Portal} />
      <Route path={"/portal"} component={Portal} />
      <Route path={"/404"} component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <TooltipProvider>
        <Toaster />
        <SystemMaintenanceGate><Router /></SystemMaintenanceGate>
      </TooltipProvider>
    </ErrorBoundary>
  );
}

export default App;
