import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, Sparkles, TrendingUp, Users, Settings, Building2, DollarSign, Camera, Video } from 'lucide-react';

interface FilterBarProps {
  activeFilter: string;
  onFilterChange: (filter: string) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

const departments = [
  { id: 'all', label: 'All', icon: null, color: 'bg-gray-100 text-gray-800 hover:bg-gray-200' },
  { id: 'photography', label: 'Photography', icon: Camera, color: 'bg-amber-100 text-amber-800 hover:bg-amber-200' },
  { id: 'videography', label: 'Videography', icon: Video, color: 'bg-blue-100 text-blue-800 hover:bg-blue-200' },
  { id: 'wow-factors', label: 'Wow Factors', icon: Sparkles, color: 'bg-gradient-to-r from-brand-purple to-brand-purple-light text-white hover:opacity-90' },
  { id: 'sales', label: 'Sales', icon: TrendingUp, color: 'bg-green-100 text-green-800 hover:bg-green-200' },
  { id: 'marketing', label: 'Marketing', icon: Users, color: 'bg-blue-100 text-blue-800 hover:bg-blue-200' },
  { id: 'operations', label: 'Operations', icon: Settings, color: 'bg-gray-100 text-gray-800 hover:bg-gray-200' },
  { id: 'hr', label: 'HR', icon: Building2, color: 'bg-pink-100 text-pink-800 hover:bg-pink-200' },
  { id: 'company', label: 'Company', icon: DollarSign, color: 'bg-purple-100 text-purple-800 hover:bg-purple-200' },
];

export default function FilterBar({ activeFilter, onFilterChange, searchQuery, onSearchChange }: FilterBarProps) {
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

          {/* Department Filters */}
          <div className="flex flex-wrap gap-2">
            <AnimatePresence mode="wait">
              {departments.map((dept) => {
                const Icon = dept.icon;
                const isActive = activeFilter === dept.id;
                
                return (
                  <motion.div
                    key={dept.id}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Button
                      variant={isActive ? "default" : "outline"}
                      size="sm"
                      onClick={() => onFilterChange(dept.id)}
                      className={`
                        transition-all duration-200 font-medium
                        ${isActive 
                          ? dept.color + ' shadow-lg ring-2 ring-primary/20' 
                          : 'bg-card/50 hover:bg-card border-card-border/60 text-card-foreground hover:text-foreground'
                        }
                      `}
                    >
                      {Icon && <Icon className="w-4 h-4 mr-2" />}
                      {dept.label}
                    </Button>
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