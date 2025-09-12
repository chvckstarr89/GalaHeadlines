import { FloatingDock } from "@/components/ui/floating-dock";
import { Grid, Camera, Video, Sparkles, TrendingUp, Users, Settings, Building2, DollarSign } from 'lucide-react';

interface BellagalaFloatingDockProps {
  activeFilter: string;
  onFilterChange: (filter: string) => void;
}

const departments = [
  { id: 'all', label: 'All', icon: Grid },
  { id: 'photography', label: 'Photography', icon: Camera },
  { id: 'videography', label: 'Videography', icon: Video },
  { id: 'wow-factors', label: 'Wow Factors', icon: Sparkles },
  { id: 'sales', label: 'Sales', icon: TrendingUp },
  { id: 'marketing', label: 'Marketing', icon: Users },
  { id: 'operations', label: 'Operations', icon: Settings },
  { id: 'hr', label: 'HR', icon: Building2 },
  { id: 'company', label: 'Company', icon: DollarSign },
];

export default function BellagalaFloatingDock({ activeFilter, onFilterChange }: BellagalaFloatingDockProps) {
  const dockItems = departments.map((dept) => {
    const Icon = dept.icon;
    const isActive = activeFilter === dept.id;
    
    return {
      title: dept.label,
      icon: (
        <Icon 
          className={`h-full w-full transition-colors ${
            isActive 
              ? 'text-blue-600 dark:text-blue-400' 
              : 'text-neutral-500 dark:text-neutral-300'
          }`} 
        />
      ),
      href: "#",
      onClick: () => onFilterChange(dept.id),
    };
  });

  return (
    <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 z-50">
      <FloatingDockWithClick items={dockItems} />
    </div>
  );
}

// Enhanced FloatingDock that supports click handlers
const FloatingDockWithClick = ({
  items,
}: {
  items: { title: string; icon: React.ReactNode; href: string; onClick?: () => void }[];
}) => {
  return (
    <div 
      className="mx-auto hidden h-16 items-end gap-4 rounded-2xl bg-gray-50/90 backdrop-blur-sm px-4 pb-3 md:flex dark:bg-neutral-900/90 shadow-lg"
      onMouseMove={(e) => {
        // Handle mouse movement for magnification effect
        const dock = e.currentTarget;
        const rect = dock.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        
        // Apply magnification to each icon based on distance
        const icons = dock.querySelectorAll('.dock-icon');
        icons.forEach((icon, index) => {
          const iconRect = (icon as HTMLElement).getBoundingClientRect();
          const iconCenterX = iconRect.left + iconRect.width / 2 - rect.left;
          const distance = Math.abs(mouseX - iconCenterX);
          const maxDistance = 150;
          const scale = Math.max(1, 1.5 - (distance / maxDistance) * 0.5);
          (icon as HTMLElement).style.transform = `scale(${scale})`;
        });
      }}
      onMouseLeave={(e) => {
        // Reset all icons to normal size
        const dock = e.currentTarget;
        const icons = dock.querySelectorAll('.dock-icon');
        icons.forEach((icon) => {
          (icon as HTMLElement).style.transform = 'scale(1)';
        });
      }}
    >
      {items.map((item, index) => (
        <button
          key={item.title}
          onClick={item.onClick}
          className="dock-icon relative flex h-10 w-10 items-center justify-center rounded-full bg-gray-200 dark:bg-neutral-800 transition-transform duration-200 ease-out hover:bg-gray-300 dark:hover:bg-neutral-700 group"
          title={item.title}
        >
          <div className="h-5 w-5">{item.icon}</div>
          
          {/* Tooltip */}
          <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
            <div className="bg-gray-900 text-white text-xs rounded px-2 py-0.5 whitespace-nowrap">
              {item.title}
            </div>
          </div>
        </button>
      ))}
    </div>
  );
};