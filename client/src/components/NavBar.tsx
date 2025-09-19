import { cn } from '@/lib/utils';
import { Grid, TrendingUp, Users, Settings, Building2, DollarSign, Building } from 'lucide-react';

interface NavBarProps {
  className?: string;
  activeDivision?: string;
  onDivisionChange?: (division: string) => void;
}

export const NavBar: React.FC<NavBarProps> = ({ className, activeDivision = 'all', onDivisionChange }) => {
  // Define divisions for filtering
  const divisions = [
    { id: 'all', label: 'All', icon: Grid },
    { id: 'sales', label: 'Sales', icon: TrendingUp },
    { id: 'marketing', label: 'Marketing', icon: Users },
    { id: 'operations', label: 'Operations', icon: Settings },
    { id: 'hr', label: 'HR', icon: Building2 },
    { id: 'finance', label: 'Finance', icon: DollarSign },
    { id: 'company', label: 'Company', icon: Building },
  ];

  return (
    <div
      className={cn(
        'w-fit relative border dark:border-brand-primary/20 border-brand-primary/30 rounded-full flex gap-1 items-center justify-center p-2 backdrop-blur-2xl bg-white/80 dark:bg-background/80',
        className
      )}
    >
      {/* Division Filter Buttons */}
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
  );
};