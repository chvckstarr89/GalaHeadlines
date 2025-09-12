

import React from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Calendar, Settings, BarChart3 } from "lucide-react"; // Removed Sparkles import
import { User } from "@/api/entities";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import SiteBackground from "./components/common/SiteBackground";

export default function Layout({ children, currentPageName }) {
  const location = useLocation();

  // Load current user to control nav visibility
  const [user, setUser] = React.useState(null);
  const [loadingUser, setLoadingUser] = React.useState(true);

  React.useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const u = await User.me();
        if (mounted) setUser(u);
      } catch (e) {
        // If there's an error (e.g., not authenticated), user remains null
        if (mounted) setUser(null); 
      } finally {
        if (mounted) setLoadingUser(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  // Helper: check for admin role
  const isAdmin = React.useCallback((u) => !!u && u.role === "admin", []);
  
  // NEW Helper: check for admin or contributor role
  const canAccessAdminConsole = React.useCallback(
    (u) => !!u && (u.role === "admin" || u.is_contributor),
    []
  );

  // Build nav items based on user role
  const navItems = React.useMemo(() => {
    const items = [
      { title: "WEEKLY HEADLINES", url: createPageUrl("Headlines"), icon: Calendar },
    ];
    if (canAccessAdminConsole(user)) {
      items.push({ title: "ADMIN CONSOLE", url: createPageUrl("Admin"), icon: Settings });
    }
    return items;
  }, [user, canAccessAdminConsole]);

  return (
    <div className="min-h-screen">
      <style>
        {`
          :root {
            --brand-blush: #DD7D78;
            --brand-charcoal: #3B3434;
            --brand-gray: #666666;
            --brand-teal: #26464F;
            --brand-teal-dark: #0E3644;
            --brand-soft: #F4E9E9;
            --brand-light-blush: #F5C4BF;
            --brand-peach: #FCCCB8;
            --brand-coral: #F58E5F;

            /* Light Theme Defaults */
            --page-bg: #FFF8F3;
            --card-bg: rgb(255 255 255 / 0.8);
            --card-border: rgb(255 255 255 / 0.4);
            --text-primary: var(--brand-charcoal);
            --text-secondary: var(--brand-gray);
            --sidebar-bg: rgb(255 255 255 / 0.8);
            --sidebar-border: rgb(231 229 228 / 0.6); /* stone-200/60 */
          }

          .dark-mode {
            /* Dark Theme Overrides */
            --page-bg: #3A3A3A;
            --card-bg: rgb(40 40 40 / 0.7); /* Darker, less transparent */
            --card-border: rgb(255 255 255 / 0.1);
            --text-primary: #F3F4F6; /* Off-white */
            --text-secondary: #9CA3AF; /* Lighter gray */
            --sidebar-bg: rgb(30 30 30 / 0.8);
            --sidebar-border: rgb(255 255 255 / 0.1);
          }
          
          .font-tiemann {
            font-family: Georgia, "Times New Roman", serif;
            font-weight: 400;
            letter-spacing: 0.02em;
          }
          
          .font-futura {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            font-weight: 500;
            letter-spacing: 0.1em;
          }
          
          .font-futura-book {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            font-weight: 400;
            letter-spacing: 0.02em;
            line-height: 1.6;
          }
          
          .brand-gradient {
            background: linear-gradient(135deg, var(--brand-soft) 0%, #ffffff 100%);
          }
          
          .animate-counter {
            counter-reset: num var(--num);
          }
          
          .animate-counter::after {
            content: counter(num);
            animation: counter 2s ease-out forwards;
          }
          
          @keyframes counter {
            from { --num: 0; }
            to { --num: var(--target); }
          }

          @media (max-width: 768px) {
            .font-tiemann {
              line-height: 1.2;
            }
          }
        `}
      </style>
      
      {/* New animated gradient background */}
      <SiteBackground />

      <SidebarProvider>
        <div className="min-h-screen flex w-full bg-[var(--page-bg)] transition-colors duration-500">
          {/* Render sidebar for admins and contributors */}
          {canAccessAdminConsole(user) && (
            <Sidebar className="border-r border-[var(--sidebar-border)] bg-[var(--sidebar-bg)] backdrop-blur-sm hidden md:flex transition-colors duration-500">
              <SidebarHeader className="border-b border-[var(--sidebar-border)] p-4 lg:p-6 transition-colors duration-500">
                <div className="flex items-center gap-2 lg:gap-3">
                  <div className="w-8 h-8 lg:w-10 lg:h-10 rounded-xl bg-gradient-to-r from-[var(--brand-blush)] to-[var(--brand-coral)] flex items-center justify-center shadow-sm">
                    <BarChart3 className="w-4 h-4 lg:w-6 lg:h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="font-tiemann text-base lg:text-lg text-[var(--text-primary)] transition-colors duration-500">Bellagala</h2>
                    <p className="font-futura text-xs text-[var(--text-secondary)] uppercase tracking-wider transition-colors duration-500">Weekly Headlines</p>
                  </div>
                </div>
              </SidebarHeader>
              
              <SidebarContent className="p-3 lg:p-4">
                <SidebarGroup>
                  <SidebarGroupLabel className="font-futura text-xs text-[var(--text-secondary)] uppercase tracking-wider px-3 py-2 transition-colors duration-500">
                    Navigation
                  </SidebarGroupLabel>
                  <SidebarGroupContent>
                    <SidebarMenu>
                      {/* Use dynamically generated navItems */}
                      {navItems.map((item) => (
                        <SidebarMenuItem key={item.title}>
                          <SidebarMenuButton 
                            asChild 
                            className={`font-futura text-xs lg:text-sm hover:bg-[var(--brand-soft)] hover:text-[var(--brand-charcoal)] transition-all duration-200 rounded-xl mb-2 ${
                              location.pathname === item.url ? 'bg-[var(--brand-soft)] text-[var(--brand-charcoal)]' : 'text-[var(--text-secondary)]'
                            }`}
                          >
                            <Link to={item.url} className="flex items-center gap-2 lg:gap-3 px-3 lg:px-4 py-2 lg:py-3">
                              <item.icon className="w-4 h-4" />
                              <span className="font-medium">{item.title}</span>
                            </Link>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      ))}
                    </SidebarMenu>
                  </SidebarGroupContent>
                </SidebarGroup>
              </SidebarContent>
            </Sidebar>
          )}

          <main className="flex-1 flex flex-col min-w-0">
            {/* Mobile top bar for admins and contributors */}
            {canAccessAdminConsole(user) && (
              <header className="bg-[var(--sidebar-bg)] backdrop-blur-md border-b border-[var(--sidebar-border)] px-4 py-3 md:hidden sticky top-0 z-40 transition-colors duration-500">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <SidebarTrigger className="hover:bg-[var(--brand-soft)] p-2 rounded-lg transition-colors duration-200" />
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-lg bg-gradient-to-r from-[var(--brand-blush)] to-[var(--brand-coral)] flex items-center justify-center">
                        <BarChart3 className="w-3 h-3 text-white" />
                      </div>
                      <h1 className="font-tiemann text-lg text-[var(--text-primary)] transition-colors duration-500">Bellagala</h1>
                    </div>
                  </div>
                </div>
              </header>
            )}

            <div className="flex-1 overflow-auto">
              {children}
            </div>
          </main>
        </div>
      </SidebarProvider>
    </div>
  );
}

