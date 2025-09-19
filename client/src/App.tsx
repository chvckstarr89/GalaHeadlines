import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { NavBar } from "@/components/NavBar";
import { BellagalaHeader } from "@/components/BellagalaHeader";
import BellagalaHeadlines from "@/components/BellagalaHeadlines";
import AdminDashboard from "@/pages/AdminDashboard";
import NotFound from "@/pages/not-found";
import { AuthGuard } from "@/components/AuthGuard";
import { useState } from "react";

function Router({ activeDivision }: { activeDivision: string }) {
  return (
    <Switch>
      <Route path="/" component={() => <BellagalaHeadlines activeDivision={activeDivision} />} />
      <Route path="/headlines" component={() => <BellagalaHeadlines activeDivision={activeDivision} />} />
      <Route path="/admin" component={AdminDashboard} />
      <Route path="/admin/:rest*" component={AdminDashboard} />
      {/* Fallback to 404 */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const [activeDivision, setActiveDivision] = useState<string>('all');

  const handleDivisionChange = (division: string) => {
    setActiveDivision(division);
  };

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthGuard>
          <div className="min-h-screen bg-background">
            {/* Navigation Bar */}
            <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-border/40 p-4">
              <div className="max-w-7xl mx-auto flex justify-center">
                <NavBar 
                  activeDivision={activeDivision}
                  onDivisionChange={handleDivisionChange}
                />
              </div>
            </header>
            
            {/* Bellagala Logo Header */}
            <BellagalaHeader />
            
            {/* Main Content */}
            <Router activeDivision={activeDivision} />
          </div>
        </AuthGuard>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
