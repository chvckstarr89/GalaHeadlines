import { cn } from '@/lib/utils';
import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'wouter';
import { useUser } from '@/hooks/useData';
import { Grid, TrendingUp, Users, Settings, Building2, DollarSign } from 'lucide-react';

interface NavBarProps {
  className?: string;
  activeDivision?: string;
  onDivisionChange?: (division: string) => void;
}

interface Tab {
  id: string;
  label: string;
  route: string;
  requiresAuth?: boolean;
  requiresAdmin?: boolean;
}

export const NavBar: React.FC<NavBarProps> = ({ className, activeDivision = 'all', onDivisionChange }) => {
  const fired = useRef(false);
  const [location, setLocation] = useLocation();
  const { data: user, isLoading: userLoading } = useUser();

  // Define divisions for filtering
  const divisions = [
    { id: 'all', label: 'All', icon: Grid },
    { id: 'sales', label: 'Sales', icon: TrendingUp },
    { id: 'marketing', label: 'Marketing', icon: Users },
    { id: 'operations', label: 'Operations', icon: Settings },
    { id: 'hr', label: 'HR', icon: Building2 },
    { id: 'finance', label: 'Finance', icon: DollarSign },
  ];

  // Define available tabs based on authentication
  const allTabs: Tab[] = [
    {
      id: 'headlines',
      label: 'Headlines',
      route: '/',
      requiresAuth: false,
    },
    {
      id: 'admin',
      label: 'Admin',
      route: '/admin',
      requiresAuth: true,
      requiresAdmin: true,
    },
  ];

  // Filter tabs based on user permissions
  const availableTabs = allTabs.filter(tab => {
    if (!tab.requiresAuth) return true;
    if (!user) return false;
    if (tab.requiresAdmin) {
      return user.isAdmin || user.role === 'admin';
    }
    return true;
  });

  // Find the current active tab based on the current location
  const getCurrentTabIndex = () => {
    const currentPath = location.split('?')[0]; // Remove query params
    const activeTabIndex = availableTabs.findIndex(tab => {
      if (tab.route === '/' && currentPath === '/') return true;
      if (tab.route === '/' && currentPath === '/headlines') return true;
      if (tab.route !== '/' && currentPath.startsWith(tab.route)) return true;
      return false;
    });
    return activeTabIndex >= 0 ? activeTabIndex : 0;
  };

  const [currentLink, setCurrentLink] = useState<{
    index: number;
    left: undefined | number;
    width: undefined | number;
  }>({
    index: getCurrentTabIndex(),
    left: undefined,
    width: undefined,
  });

  /**
   * TailwindCSS scans your codebase and based on that generates styles
   * TailwindCSS does not allow to concatenate class names, so just wrote down all possible combinations
   * Using Bellagala brand colors (coral/teal) instead of neutral
   */
  const defaultSelectedTabStyles = [
    '[&:nth-child(1)]:dark:bg-brand-primary [&:nth-child(1)]:bg-brand-primary',
    '[&:nth-child(2)]:dark:bg-brand-primary [&:nth-child(2)]:bg-brand-primary',
    '[&:nth-child(3)]:dark:bg-brand-primary [&:nth-child(3)]:bg-brand-primary',
    '[&:nth-child(4)]:dark:bg-brand-primary [&:nth-child(4)]:bg-brand-primary',
  ];

  // Update current link when location changes
  useEffect(() => {
    const newIndex = getCurrentTabIndex();
    const element = document.getElementById(`nav-btn-${newIndex}`);
    if (element) {
      setCurrentLink({
        left: element.offsetLeft,
        width: element.getBoundingClientRect().width,
        index: newIndex,
      });
    }
  }, [location, availableTabs.length]);

  // Initialize current link position
  useEffect(() => {
    const currentIndex = getCurrentTabIndex();
    const element = document.getElementById(`nav-btn-${currentIndex}`);
    if (element) {
      setCurrentLink({
        left: element.offsetLeft,
        width: element.getBoundingClientRect().width,
        index: currentIndex,
      });
    }
  }, [availableTabs.length, user]);

  // Handle tab click
  const handleTabClick = (tabIndex: number, route: string) => {
    fired.current = true;
    const element = document.getElementById(`nav-btn-${tabIndex}`);
    if (element) {
      setCurrentLink({
        left: element.offsetLeft,
        width: element.getBoundingClientRect().width,
        index: tabIndex,
      });
    }
    setLocation(route);
  };

  // Show at least public tabs while loading to prevent layout shift
  const tabsToShow = userLoading 
    ? allTabs.filter(tab => !tab.requiresAuth)  // Show only public tabs while loading
    : availableTabs;

  // Don't render if no tabs available at all
  if (tabsToShow.length === 0) {
    return null;
  }

  return (
    <div
      className={cn(
        'w-fit relative border dark:border-brand-primary/20 border-brand-primary/30 rounded-full flex gap-5 items-center justify-center p-2 backdrop-blur-2xl bg-white/80 dark:bg-background/80',
        className
      )}
    >
      {tabsToShow.map((tab, i) => (
        <button
          key={tab.id}
          id={`nav-btn-${i}`}
          onClick={() => handleTabClick(i, tab.route)}
          className={cn(
            'transition-colors duration-200 flex items-center justify-center rounded-full h-fit px-4 py-2 text-nowrap font-medium',
            currentLink.index === i && 'dark:text-brand-primary-foreground text-brand-primary-foreground',
            fired.current ? '' : defaultSelectedTabStyles[getCurrentTabIndex()]
          )}
          data-testid={`nav-tab-${tab.id}`}
        >
          {tab.label}
        </button>
      ))}
      
      {/* Division Filter Buttons */}
      <div className="flex gap-1 ml-4 border-l border-border/40 pl-4">
        {divisions.map((division) => {
          const Icon = division.icon;
          const isActive = activeDivision === division.id;
          
          return (
            <button
              key={division.id}
              onClick={() => onDivisionChange?.(division.id)}
              className={cn(
                'flex items-center gap-2 px-3 py-2 rounded-full text-sm font-medium transition-all',
                isActive 
                  ? 'bg-brand-primary/20 text-brand-primary border border-brand-primary/30' 
                  : 'hover:bg-muted/50 text-muted-foreground hover:text-foreground'
              )}
              data-testid={`division-filter-${division.id}`}
            >
              <Icon className="w-4 h-4" />
              <span className="hidden sm:inline">{division.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};