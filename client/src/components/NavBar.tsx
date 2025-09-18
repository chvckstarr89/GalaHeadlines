import { cn } from '@/lib/utils';
import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'wouter';
import { useUser } from '@/hooks/useData';

interface NavBarProps {
  className?: string;
}

interface Tab {
  id: string;
  label: string;
  route: string;
  requiresAuth?: boolean;
  requiresAdmin?: boolean;
}

export const NavBar: React.FC<NavBarProps> = ({ className }) => {
  const fired = useRef(false);
  const [location, setLocation] = useLocation();
  const { data: user, isLoading: userLoading } = useUser();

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
      
      {/* Active tab indicator background */}
      <div className="absolute inset-0 h-full p-2 -z-[1] overflow-hidden">
        <div className="relative h-full w-full overflow-hidden">
          <div
            style={{
              left: `calc(${currentLink.left || 0}px - 0.75rem + 0.25rem)`,
              width: `${currentLink.width || 0}px`,
            }}
            className={cn(
              'transition-[color,left,width] duration-300 absolute top-1/2 -translate-y-1/2 h-full rounded-full -z-[1]',
              // Skip animation on page load, use Bellagala brand colors
              fired.current ? 'dark:bg-brand-primary bg-brand-primary' : 'bg-transparent'
            )}
          />
        </div>
      </div>
    </div>
  );
};