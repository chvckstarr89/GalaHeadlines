import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, Sparkles, TrendingUp, Users, Settings, Building2, DollarSign, Camera, Video, Grid, Menu, X } from 'lucide-react';

interface FilterBarProps {
  activeFilter: string;
  onFilterChange: (filter: string) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onMenuToggle?: () => void;
  isMenuOpen?: boolean;
}

const departments = [
  { id: 'all', label: 'All', icon: Grid, color: 'bg-muted text-muted-foreground hover:bg-accent' },
  { id: 'sales', label: 'Sales', icon: TrendingUp, color: 'bg-brand-secondary/20 text-brand-secondary hover:bg-brand-secondary/30' },
  { id: 'marketing', label: 'Marketing', icon: Users, color: 'bg-brand-primary/20 text-brand-primary hover:bg-brand-primary/30' },
  { id: 'operations', label: 'Operations', icon: Settings, color: 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300' },
  { id: 'hr', label: 'HR', icon: Building2, color: 'bg-brand-accent/30 text-brand-accent-foreground hover:bg-brand-accent/40' },
  { id: 'finance', label: 'Finance', icon: DollarSign, color: 'bg-brand-neutral/30 text-brand-neutral-foreground hover:bg-brand-neutral/40' },
];

export default function FilterBar({ activeFilter, onFilterChange, searchQuery, onSearchChange, onMenuToggle, isMenuOpen = false }: FilterBarProps) {
  const [searchFocused, setSearchFocused] = useState(false);

  return (
    <div className="sticky top-0 z-40 bg-background/80 backdrop-blur-md border-b border-border/40 p-4">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col gap-4">
          {/* Search Bar */}
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              placeholder="Search headlines..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              className="pl-10 bg-card/50 backdrop-blur-sm border-card-border/60 focus:bg-card focus:border-primary/20"
            />
          </div>

          {/* Department Filter Buttons */}
          <div className="flex flex-wrap gap-2">
            {departments.map((department) => {
              const Icon = department.icon;
              const isActive = activeFilter === department.id;
              
              return (
                <Button
                  key={department.id}
                  variant={isActive ? "default" : "outline"}
                  size="sm"
                  onClick={() => onFilterChange(department.id)}
                  className={`flex items-center gap-2 transition-all ${
                    isActive 
                      ? 'bg-brand-primary text-brand-primary-foreground hover:bg-brand-primary/90' 
                      : 'bg-card/50 hover:bg-card border-card-border/60'
                  }`}
                  data-testid={`filter-${department.id}`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{department.label}</span>
                </Button>
              );
            })}
          </div>

          {/* Admin Menu Toggle */}
          <div className="flex items-center">
            {onMenuToggle && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="relative group"
              >
                <Button
                  variant="outline"
                  size="icon"
                  onClick={onMenuToggle}
                  className="w-12 h-12 transition-colors bg-card/50 hover:bg-card border-card-border/60 text-card-foreground hover:text-foreground"
                  data-testid="button-menu-toggle"
                >
                  {isMenuOpen ? (
                    <X className="w-8 h-8" strokeWidth={2} />
                  ) : (
                    <Menu className="w-8 h-8" strokeWidth={2} />
                  )}
                  <span className="sr-only">{isMenuOpen ? 'Close Menu' : 'Open Menu'}</span>
                </Button>
                
                {/* Tooltip */}
                <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
                  <div className="bg-gray-900 text-white text-xs rounded px-2 py-1 whitespace-nowrap">
                    {isMenuOpen ? 'Close Menu' : 'Open Menu'}
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}