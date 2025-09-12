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
  { id: 'all', label: 'All', icon: Grid, color: 'bg-gray-100 text-gray-800 hover:bg-gray-200' },
  { id: 'photography', label: 'Photography', icon: Camera, color: 'bg-amber-100 text-amber-800 hover:bg-amber-200' },
  { id: 'videography', label: 'Videography', icon: Video, color: 'bg-blue-100 text-blue-800 hover:bg-blue-200' },
  { id: 'wow-factors', label: 'Wow Factors', icon: Sparkles, color: 'bg-gradient-to-r from-brand-purple to-brand-purple-light text-white hover:opacity-90' },
  { id: 'sales', label: 'Sales', icon: TrendingUp, color: 'bg-green-100 text-green-800 hover:bg-green-200' },
  { id: 'marketing', label: 'Marketing', icon: Users, color: 'bg-blue-100 text-blue-800 hover:bg-blue-200' },
  { id: 'operations', label: 'Operations', icon: Settings, color: 'bg-gray-100 text-gray-800 hover:bg-gray-200' },
  { id: 'hr', label: 'HR', icon: Building2, color: 'bg-pink-100 text-pink-800 hover:bg-pink-200' },
  { id: 'company', label: 'Company', icon: DollarSign, color: 'bg-purple-100 text-purple-800 hover:bg-purple-200' },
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

          {/* Navigation and Department Filters */}
          <div className="flex flex-wrap gap-3 items-center">
            {/* Menu Toggle Button */}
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
                  className="w-24 h-16 group-hover:w-32 transition-all duration-500 ease-out relative overflow-hidden bg-card/50 hover:bg-card border-card-border/60 text-card-foreground hover:text-foreground"
                  data-testid="button-menu-toggle"
                >
                  {/* Icon - fades out on hover */}
                  {isMenuOpen ? (
                    <X className="w-20 h-20 absolute left-2 top-1/2 -translate-y-1/2 transition-all duration-300 group-hover:opacity-0 group-hover:left-0" />
                  ) : (
                    <Menu className="w-20 h-20 absolute left-2 top-1/2 -translate-y-1/2 transition-all duration-300 group-hover:opacity-0 group-hover:left-0" />
                  )}
                  
                  {/* Text - appears on hover */}
                  <span className="absolute inset-0 flex items-center justify-center text-sm font-medium opacity-0 group-hover:opacity-100 transition-all duration-300 delay-150">
                    {isMenuOpen ? 'Close' : 'Menu'}
                  </span>
                </Button>
                
                {/* Tooltip */}
                <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
                  <div className="bg-gray-900 text-white text-xs rounded px-2 py-1 whitespace-nowrap">
                    {isMenuOpen ? 'Close Menu' : 'Open Menu'}
                  </div>
                </div>
              </motion.div>
            )}

            {/* Divider */}
            {onMenuToggle && <div className="w-px h-12 bg-border/40" />}

            {/* Department Filters - Square Icon Buttons with Hover Text */}
            <AnimatePresence>
              {departments.map((dept) => {
                const Icon = dept.icon;
                const isActive = activeFilter === dept.id;
                
                return (
                  <motion.div
                    key={dept.id}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className="relative group"
                  >
                    <Button
                      variant={isActive ? "default" : "outline"}
                      size="icon"
                      onClick={() => onFilterChange(dept.id)}
                      className={`
                        w-24 h-16 transition-all duration-500 ease-out relative overflow-hidden
                        ${dept.label === 'All' ? 'group-hover:w-20' : 
                          dept.label === 'Photography' ? 'group-hover:w-44' :
                          dept.label === 'Videography' ? 'group-hover:w-44' :
                          dept.label === 'Wow Factors' ? 'group-hover:w-40' :
                          dept.label === 'Sales' ? 'group-hover:w-24' :
                          dept.label === 'Marketing' ? 'group-hover:w-36' :
                          dept.label === 'Operations' ? 'group-hover:w-40' :
                          dept.label === 'HR' ? 'group-hover:w-16' :
                          dept.label === 'Company' ? 'group-hover:w-36' : 'group-hover:w-32'}
                        ${isActive 
                          ? dept.color + ' shadow-lg ring-2 ring-primary/20' 
                          : 'bg-card/50 hover:bg-card border-card-border/60 text-card-foreground hover:text-foreground'
                        }
                      `}
                      data-testid={`filter-${dept.id}`}
                    >
                      {/* Icon - slides to left on hover */}
                      <Icon className="w-20 h-20 absolute left-2 top-1/2 -translate-y-1/2 transition-all duration-300 group-hover:opacity-0 group-hover:left-0" />
                      
                      {/* Text - appears on hover */}
                      <span className="absolute inset-0 flex items-center justify-center text-sm font-medium opacity-0 group-hover:opacity-100 transition-all duration-300 delay-150">
                        {dept.label}
                      </span>
                    </Button>
                    
                    {/* Tooltip for better accessibility */}
                    <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
                      <div className="bg-gray-900 text-white text-xs rounded px-2 py-1 whitespace-nowrap">
                        {dept.label}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}