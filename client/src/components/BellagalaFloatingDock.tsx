import { FloatingDock } from "@/components/ui/floating-dock";
import { Grid, Camera, Video, Sparkles, TrendingUp, Users, Settings, Building2, DollarSign } from 'lucide-react';

interface BellagalaFloatingDockProps {
  activeFilter: string;
  onFilterChange: (filter: string) => void;
}

const departments = [
  { id: 'all', label: 'All', icon: Grid },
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
              ? 'text-brand-secondary dark:text-brand-secondary' 
              : 'text-brand-primary/70 dark:text-brand-primary/60'
          }`} 
        />
      ),
      href: "#",
      onClick: () => onFilterChange(dept.id),
    };
  });

  return (
    <FloatingDockWithClick items={dockItems} />
  );
}

// Enhanced FloatingDock that supports click handlers
const FloatingDockWithClick = ({
  items,
}: {
  items: { title: string; icon: React.ReactNode; href: string; onClick?: () => void }[];
}) => {
  let iconCenters: number[] = [];
  let dockLeft = 0;
  let icons: HTMLElement[] = [];
  let animationId: number | null = null;
  let currentScales: number[] = [];

  const initializeDock = (dock: HTMLDivElement) => {
    const dockRect = dock.getBoundingClientRect();
    dockLeft = dockRect.left;
    icons = Array.from(dock.querySelectorAll('.dock-icon')) as HTMLElement[];
    
    // Cache icon centers using getBoundingClientRect for accurate positioning
    iconCenters = icons.map((icon) => {
      const iconRect = icon.getBoundingClientRect();
      return iconRect.left + iconRect.width / 2 - dockLeft;
    });
    currentScales = new Array(icons.length).fill(1);
    
    // Set transform origin for smooth scaling
    icons.forEach(icon => {
      icon.style.transformOrigin = 'bottom center';
      icon.style.willChange = 'transform';
    });
  };

  const updateScales = (mouseX: number) => {
    if (animationId) return; // Already animating
    
    animationId = requestAnimationFrame(() => {
      icons.forEach((icon, index) => {
        const distance = Math.abs(mouseX - iconCenters[index]);
        
        // Responsive parameters based on icon size
        const iconRect = icon.getBoundingClientRect();
        const iconSize = iconRect.width;
        
        // MacOS-style dramatic magnification parameters
        const influenceRadius = iconSize * 0.8; // Much tighter influence zone
        const maxScale = 1.4; // More subtle maximum scale for closest icon
        const minScale = 0.9; // Less dramatic shrink for distant icons
        
        // Sharp exponential falloff for dramatic effect
        const normalizedDistance = Math.min(distance / influenceRadius, 2);
        const falloff = Math.exp(-normalizedDistance * normalizedDistance * 3); // Steeper curve
        
        // Calculate target scale with dramatic contrast
        const targetScale = minScale + (maxScale - minScale) * falloff;
        
        // More dramatic easing - faster response, sharper transitions
        const easingFactor = distance < influenceRadius ? 0.4 : 0.6; // Faster when close
        currentScales[index] += (targetScale - currentScales[index]) * easingFactor;
        
        icon.style.transform = `scale(${currentScales[index]})`;
      });
      
      animationId = null;
    });
  };

  return (
    <div 
      className="mx-auto flex h-16 sm:h-20 items-end gap-2 sm:gap-4 md:gap-6 px-3 sm:px-4 md:px-6 pb-3 sm:pb-4"
      onPointerEnter={(e) => {
        initializeDock(e.currentTarget);
      }}
      onPointerMove={(e) => {
        if (iconCenters.length === 0) return;
        const mouseX = e.clientX - dockLeft;
        updateScales(mouseX);
      }}
      onPointerLeave={(e) => {
        // Smooth reset to normal size
        if (animationId) {
          cancelAnimationFrame(animationId);
          animationId = null;
        }
        
        // Animate back to normal size smoothly
        const resetAnimation = () => {
          let needsUpdate = false;
          
          icons.forEach((icon, index) => {
            if (Math.abs(currentScales[index] - 1) > 0.01) {
              currentScales[index] += (1 - currentScales[index]) * 0.3;
              icon.style.transform = `scale(${currentScales[index]})`;
              needsUpdate = true;
            } else {
              currentScales[index] = 1;
              icon.style.transform = 'scale(1)';
            }
          });
          
          if (needsUpdate) {
            requestAnimationFrame(resetAnimation);
          }
        };
        
        resetAnimation();
      }}
    >
      {items.map((item, index) => (
        <button
          key={item.title}
          onClick={item.onClick}
          className="dock-icon relative flex h-10 w-10 sm:h-11 sm:w-11 md:h-12 md:w-12 items-center justify-center rounded-full bg-brand-accent/40 dark:bg-brand-primary/20 transition-colors duration-300 ease-in-out hover:bg-brand-primary/30 dark:hover:bg-brand-primary/30 group shrink-0 touch-manipulation"
          style={{ transformOrigin: 'center' }}
          title={item.title}
        >
          <div className="h-5 w-5 sm:h-5 sm:w-5 md:h-6 md:w-6">{item.icon}</div>
          
          {/* Tooltip - Hidden on small screens */}
          <div className="absolute -bottom-9 left-1/2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-all duration-300 ease-in-out pointer-events-none hidden sm:block">
            <div className="bg-brand-primary text-brand-primary-foreground text-xs rounded px-2 py-0.5 whitespace-nowrap">
              {item.title}
            </div>
          </div>
        </button>
      ))}
    </div>
  );
};