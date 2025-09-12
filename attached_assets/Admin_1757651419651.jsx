
import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Settings, BarChart3, FileText, Star, Calendar } from "lucide-react";
import SalesManager from "../components/admin/SalesManager";
import HeadlinesManager from "../components/admin/HeadlinesManager";
import ReviewsManager from "../components/admin/ReviewsManager";
import WeekManager from "../components/admin/WeekManager";
import { User } from "@/api/entities";
import { Button } from "@/components/ui/button";

export default function Admin() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("");

  useEffect(() => {
    // This effect now also handles setting the tab from URL parameters
    const urlParams = new URLSearchParams(window.location.search);
    const initialTab = urlParams.get('tab');

    let mounted = true;
    (async () => {
      try {
        const u = await User.me();
        if (mounted) {
          setUser(u);
          // Set tab after user is confirmed and we know their role
          const isAdminUser = !!u && u.role === "admin";
          const allPossibleTabs = [
            "sales", "headlines", "reviews", "weeks"
          ];
          const contributorAllowedTabs = ["headlines", "reviews"];

          if (initialTab) {
             // Ensure the tab from URL is valid for the user's role
            if (isAdminUser && allPossibleTabs.includes(initialTab)) {
              setActiveTab(initialTab);
            } else if (!!u && u.is_contributor && contributorAllowedTabs.includes(initialTab)) {
              setActiveTab(initialTab);
            }
            // If initialTab is present but not valid for the user's role,
            // activeTab will remain empty, and the second useEffect will set the default.
          }
        }
      } catch (e) {
        if (mounted) setUser(null);
      } finally {
        if (mounted) setAuthLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const handleLogin = async () => {
    await User.loginWithRedirect(window.location.href);
  };

  const isAdmin = (u) => !!u && u.role === "admin";
  const canAccessAdminConsole = (u) => !!u && (u.role === "admin" || u.is_contributor);

  // Define all possible tabs
  const allTabItems = [
    { id: "sales", label: "SALES & GOALS", icon: BarChart3, description: "Manage weekly sales goals and actual numbers" },
    { id: "headlines", label: "HEADLINES", icon: FileText, description: "Create and edit departmental headlines" },
    { id: "reviews", label: "REVIEWS", icon: Star, description: "Manage client testimonials and reviews" },
    { id: "weeks", label: "WEEKS", icon: Calendar, description: "Configure weekly periods and publishing" }
  ];

  // Filter tabs based on user role
  const tabItems = isAdmin(user)
    ? allTabItems
    : allTabItems.filter(tab => tab.id === 'headlines' || tab.id === 'reviews');

  // Set initial active tab only once if not set by URL
  useEffect(() => {
    if (user && tabItems.length > 0 && !activeTab) {
      setActiveTab(tabItems[0].id);
    }
  }, [user, tabItems, activeTab]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--brand-blush)] mx-auto mb-4"></div>
          <p className="font-futura-book text-[var(--text-secondary)] transition-colors duration-500">Checking access…</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <Card className="bg-[var(--card-bg)] backdrop-blur-sm border-0 shadow-xl max-w-md w-full transition-colors duration-500">
          <CardHeader>
            <CardTitle className="font-tiemann text-2xl text-[var(--text-primary)] transition-colors duration-500">Admin Access Required</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="font-futura-book text-[var(--text-secondary)] transition-colors duration-500">
              Please sign in to access the Admin Console.
            </p>
            <div className="flex justify-center">
              <Button onClick={handleLogin} className="bg-[var(--brand-charcoal)] hover:bg-[var(--brand-charcoal)]/90">
                Sign in
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!canAccessAdminConsole(user)) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <Card className="bg-[var(--card-bg)] backdrop-blur-sm border-0 shadow-xl max-w-md w-full transition-colors duration-500">
          <CardHeader>
            <CardTitle className="font-tiemann text-2xl text-[var(--text-primary)] transition-colors duration-500">Access Denied</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="font-futura-book text-[var(--text-secondary)] transition-colors duration-500">
              Your account does not have sufficient permissions to access this page.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <div className="max-w-7xl mx-auto px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-12"
        >
          <div className="flex items-center gap-4 mb-6">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-r from-[var(--brand-charcoal)] to-[var(--brand-teal)] flex items-center justify-center shadow-lg">
              <Settings className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-tiemann text-4xl text-[var(--text-primary)] transition-colors duration-500">
                Admin Console
              </h1>
              <p className="font-futura-book text-lg text-[var(--text-secondary)] mt-1 transition-colors duration-500">
                {isAdmin(user) ? 'Manage content and settings for Weekly Headlines' : 'Contribute to Weekly Headlines'}
              </p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          <Card className="bg-[var(--card-bg)] backdrop-blur-sm border-0 shadow-xl transition-colors duration-500">
            <CardContent className="p-0">
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <div className="border-b border-[var(--sidebar-border)] transition-colors duration-500">
                  <TabsList className="h-auto p-6 bg-transparent gap-4 justify-start flex-wrap">
                    {tabItems.map((tab) => (
                      <TabsTrigger
                        key={tab.id}
                        value={tab.id}
                        className={`font-futura text-sm px-6 py-3 rounded-xl transition-all duration-200 data-[state=active]:bg-[var(--brand-charcoal)] data-[state=active]:text-white data-[state=active]:shadow-lg hover:bg-[var(--brand-soft)] flex items-center gap-2 ${
                          activeTab === tab.id
                            ? 'bg-[var(--brand-charcoal)] text-white shadow-lg'
                            : 'text-[var(--text-secondary)] bg-transparent'
                        }`}
                      >
                        <tab.icon className="w-4 h-4" />
                        {tab.label}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </div>

                <div className="p-6">
                  {isAdmin(user) && (
                    <>
                      <TabsContent value="sales" className="mt-0">
                          <div className="mb-6">
                            <h3 className="font-tiemann text-2xl text-[var(--text-primary)] mb-2 transition-colors duration-500">
                              Sales & Goals Management
                            </h3>
                            <p className="font-futura-book text-[var(--text-secondary)] transition-colors duration-500">
                              Configure sales sections, set weekly goals, and update actual numbers.
                            </p>
                          </div>
                          <SalesManager />
                      </TabsContent>
                      <TabsContent value="weeks" className="mt-0">
                        <div className="mb-6">
                          <h3 className="font-tiemann text-2xl text-[var(--text-primary)] mb-2 transition-colors duration-500">
                            Week Periods Management
                          </h3>
                          <p className="font-futura-book text-[var(--text-secondary)] transition-colors duration-500">
                            Configure weekly periods and manage publishing status.
                          </p>
                        </div>
                        <WeekManager />
                      </TabsContent>
                    </>
                  )}

                  <TabsContent value="headlines" className="mt-0">
                    <div className="mb-6">
                      <h3 className="font-tiemann text-2xl text-[var(--text-primary)] mb-2 transition-colors duration-500">
                        Headlines Management
                      </h3>
                      <p className="font-futura-book text-[var(--text-secondary)] transition-colors duration-500">
                        Create, edit, and organize headlines across all departments.
                      </p>
                    </div>
                    <HeadlinesManager />
                  </TabsContent>

                  <TabsContent value="reviews" className="mt-0">
                    <div className="mb-6">
                      <h3 className="font-tiemann text-2xl text-[var(--text-primary)] mb-2 transition-colors duration-500">
                        Reviews Management
                      </h3>
                      <p className="font-futura-book text-[var(--text-secondary)] transition-colors duration-500">
                        Manage client testimonials and showcase positive feedback.
                      </p>
                    </div>
                    <ReviewsManager />
                  </TabsContent>
                </div>
              </Tabs>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
