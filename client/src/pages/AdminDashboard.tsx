import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { useLocation, Link } from 'wouter';
import { useUser } from '@/hooks/useData';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { AlertCircle, ArrowLeft, FileText, FolderOpen, Star, BarChart3, Image, Users, Shield, Home, Target, Calendar } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

// Import tab components (we'll create these)
import HeadlinesTab from '../components/admin/HeadlinesTab';
import GalleryTab from '../components/admin/GalleryTab';
import ReviewsTab from '../components/admin/ReviewsTab';
import MetricsTab from '../components/admin/MetricsTab';
import MediaTab from '../components/admin/MediaTab';
import SalesTab from '../components/admin/SalesTab';
import UsersTab from '../components/admin/UsersTab';
import WeeklyContentTab from '../components/admin/WeeklyContentTab';
import AdminToggleButton from '../components/AdminToggleButton';

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  profileImageUrl?: string;
  isAdmin: boolean;
}

const AdminDashboard = () => {
  const [location, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState('headlines');
  const { toast } = useToast();

  // Get current user and verify admin access
  const { data: user, isLoading: userLoading, error: userError } = useUser();

  // Check admin access using both legacy isAdmin and new role field
  const hasAdminAccess = user?.isAdmin || user?.role === 'admin';
  const isActiveUser = user?.status !== 'suspended';
  
  // Don't redirect away from admin - show access denied UI instead
  useEffect(() => {
    if (!userLoading && !user) {
      // Only show toast, don't auto-redirect
      toast({
        title: "Authentication Required", 
        description: "Please log in to access the admin dashboard.",
        variant: "destructive",
      });
    }
  }, [user, userLoading, toast]);

  // Parse tab from URL hash or default to headlines
  useEffect(() => {
    const hash = window.location.hash.replace('#', '');
    if (hash && ['sales', 'headlines', 'gallery', 'reviews', 'metrics', 'media', 'weekly', 'users'].includes(hash)) {
      setActiveTab(hash);
    }
  }, [location]);

  // Update URL hash when tab changes
  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    window.location.hash = tab;
  };

  // Loading state for authentication
  if (userLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Checking authentication...</p>
        </div>
      </div>
    );
  }

  // Error state for authentication
  if (userError || (!userLoading && !user)) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-600">
              <AlertCircle className="w-5 h-5" />
              Access Denied
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground mb-4">
              You need to be logged in with admin privileges to access this area.
            </p>
            <div className="flex gap-2">
              <Button onClick={() => window.location.href = '/api/login'} className="flex-1">
                Log In
              </Button>
              <Button variant="outline" onClick={() => setLocation('/')} className="flex-1">
                Go Home
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Access denied for non-admin users (don't redirect, show UI)
  if (user && !hasAdminAccess) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-orange-600">
              <Shield className="w-5 h-5" />
              Admin Access Required
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground mb-4">
              You need admin privileges to access this dashboard. Your account status: {user.role || 'pending'}
            </p>
            <div className="space-y-2">
              <Button variant="outline" onClick={() => setLocation('/')} className="w-full">
                <Home className="w-4 h-4 mr-2" />
                Return to Headlines
              </Button>
              <Button variant="ghost" onClick={() => window.location.href = '/api/logout'} className="w-full">
                Logout
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const sidebarStyle = {
    "--sidebar-width": "24rem", // Increased from 20rem for better text display
    "--sidebar-width-icon": "4rem",
  };

  const menuItems = [
    {
      id: 'sales',
      title: 'Sales & Goals',
      icon: Target,
      description: 'Configure sales sections, set weekly goals, and update actual numbers',
    },
    {
      id: 'headlines',
      title: 'Headlines',
      icon: FileText,
      description: 'Manage company headlines and announcements',
    },
    {
      id: 'gallery',
      title: 'Gallery Collections',
      icon: FolderOpen,
      description: 'Organize photo galleries and portfolios',
    },
    {
      id: 'reviews',
      title: 'Reviews',
      icon: Star,
      description: 'Manage client testimonials and feedback',
    },
    {
      id: 'metrics',
      title: 'Sales Metrics',
      icon: BarChart3,
      description: 'Track performance and KPI data',
    },
    {
      id: 'media',
      title: 'Media Assets',
      icon: Image,
      description: 'Organize images, videos and files',
    },
    {
      id: 'weekly',
      title: 'Weekly Content',
      icon: Calendar,
      description: 'Manage weekly publications, quotes, and content submissions',
    },
    {
      id: 'users',
      title: 'User Management',
      icon: Users,
      description: 'Manage user accounts, roles, and permissions',
    },
  ];

  const renderTabContent = () => {
    switch (activeTab) {
      case 'sales':
        return <SalesTab />;
      case 'headlines':
        return <HeadlinesTab />;
      case 'gallery':
        return <GalleryTab />;
      case 'reviews':
        return <ReviewsTab />;
      case 'metrics':
        return <MetricsTab />;
      case 'media':
        return <MediaTab />;
      case 'weekly':
        return <WeeklyContentTab />;
      case 'users':
        return <UsersTab />;
      default:
        return <HeadlinesTab />;
    }
  };

  return (
    <SidebarProvider style={sidebarStyle as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <Sidebar>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel className="text-lg font-bold text-brand-primary mb-4 font-secondary">
                Admin Dashboard
              </SidebarGroupLabel>
              <div className="px-3 mb-6">
                <div className="flex items-center gap-3 p-3 rounded-lg bg-brand-primary/5">
                  <div className="w-9 h-9 rounded-full bg-brand-primary flex items-center justify-center text-white text-sm font-semibold">
                    {user.firstName?.charAt(0) || user.email.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-brand-primary truncate mb-1">
                      {user.firstName} {user.lastName}
                    </p>
                    <p className="text-xs text-brand-primary/70 truncate">{user.email}</p>
                  </div>
                  <Badge variant="secondary" className="bg-brand-primary/10 text-brand-primary text-xs font-secondary">
                    <Shield className="w-3 h-3 mr-1" />
                    Admin
                  </Badge>
                </div>
              </div>
              <Separator className="mb-6" />
              <SidebarGroupContent>
                <SidebarMenu>
                  {menuItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    
                    return (
                      <SidebarMenuItem key={item.id} className="mb-1">
                        <SidebarMenuButton 
                          onClick={() => handleTabChange(item.id)}
                          className={`w-full px-4 py-6 min-h-[72px] ${isActive ? 'bg-brand-primary/10 text-brand-primary border-r-2 border-brand-primary' : 'hover-elevate'}`}
                          data-testid={`button-tab-${item.id}`}
                        >
                          <Icon className={`w-6 h-6 flex-shrink-0 mr-4 ${isActive ? 'text-brand-primary' : 'text-muted-foreground'}`} />
                          <div className="flex-1 min-w-0 text-left space-y-1">
                            <p className={`font-medium text-base leading-snug ${isActive ? 'text-brand-primary' : 'text-foreground'}`}>
                              {item.title}
                            </p>
                            <p className="text-sm text-muted-foreground leading-snug line-clamp-2">
                              {item.description}
                            </p>
                          </div>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
              <Separator className="my-6" />
              <div className="px-3 pb-2">
                <Button
                  variant="outline"
                  className="w-full justify-start hover-elevate py-3"
                  onClick={() => setLocation('/')}
                  data-testid="button-back-to-site"
                >
                  <ArrowLeft className="w-4 h-4 mr-3" />
                  Back to Headlines
                </Button>
              </div>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>

        <div className="flex flex-col flex-1">
          <header className="flex items-center justify-between p-4 border-b bg-white/95 backdrop-blur-sm sticky top-0 z-10">
            <div className="flex items-center gap-4">
              <SidebarTrigger data-testid="button-sidebar-toggle" />
              <div>
                <h1 className="text-xl font-bold text-foreground">
                  {menuItems.find(item => item.id === activeTab)?.title || 'Admin Dashboard'}
                </h1>
                <p className="text-sm text-muted-foreground">
                  {menuItems.find(item => item.id === activeTab)?.description || 'Manage your content'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></div>
                Live
              </Badge>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => window.location.href = '/api/logout'}
                data-testid="button-logout"
              >
                <Users className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>
          </header>

          <main className="flex-1 overflow-auto bg-slate-50/50">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="h-full"
            >
              {renderTabContent()}
            </motion.div>
          </main>
        </div>
      </div>
      
      {/* Admin Toggle Button */}
      <AdminToggleButton />
    </SidebarProvider>
  );
};

export default AdminDashboard;