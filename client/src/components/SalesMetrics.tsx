import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { TrendingUp, TrendingDown, DollarSign, Users, Target, List, Rows, Calendar } from 'lucide-react';
import CircularProgress from '@/components/ui/circular-progress';
import SalesKPICards from './SalesKPICards';
import type { SalesMetric } from './SalesMetricCard';

type ViewMode = 'compact' | 'table';
type FilterType = 'services' | 'venues';

interface SalesMetricsProps {
  metrics: SalesMetric[];
}

const categoryConfig = {
  revenue: {
    icon: DollarSign,
    gradient: 'bg-gradient-to-br from-dept-sales to-emerald-600',
    bgLight: 'bg-dept-sales/5',
    textColor: 'text-dept-sales',
    label: 'Deals'
  },
  bookings: {
    icon: Target,
    gradient: 'bg-gradient-to-br from-dept-marketing to-cyan-600',
    bgLight: 'bg-dept-marketing/5',
    textColor: 'text-dept-marketing',
    label: 'Deals'
  },
  leads: {
    icon: Users,
    gradient: 'bg-gradient-to-br from-brand-secondary to-violet-600',
    bgLight: 'bg-brand-secondary/5',
    textColor: 'text-brand-secondary',
    label: 'Leads'
  },
  performance: {
    icon: TrendingUp,
    gradient: 'bg-gradient-to-br from-brand-accent to-red-600',
    bgLight: 'bg-brand-accent/5',
    textColor: 'text-brand-accent',
    label: 'Performance'
  }
};

const formatValue = (value: number, format: string) => {
  switch (format) {
    case 'currency':
      return `$${value.toLocaleString()}`;
    case 'percentage':
      return `${value}%`;
    default:
      return value.toLocaleString();
  }
};

// Helper function to extract year from metric title
function extractYearFromTitle(title: string): number | null {
  const yearMatch = title.match(/\b(20[0-3]\d)\b/);
  return yearMatch ? parseInt(yearMatch[1], 10) : null;
}

// Helper function to clean metric titles by removing years and location markers
function cleanMetricTitle(title: string): string {
  // Remove 4-digit years, year ranges, and location markers
  return title
    .replace(/\b20[0-3]\d\b/g, '') // Remove years like 2020, 2025, 2030
    .replace(/\b20[0-3]\d-20[0-3]\d\b/g, '') // Remove year ranges like 2023-2024
    .replace(/\s*\([^)]*\)\s*/g, '') // Remove parenthetical content like (MN), (NATIONAL), etc.
    .replace(/\s+/g, ' ') // Clean up multiple spaces
    .replace(/\s*[-,]\s*$/g, '') // Remove trailing dashes or commas
    .replace(/^\s*[-,]\s*/g, '') // Remove leading dashes or commas
    .trim(); // Remove leading/trailing whitespace
}


// Enhanced Compact KPI Strip Component with Circular Progress
function CompactMetricChip({ metric }: { metric: SalesMetric }) {
  const config = categoryConfig[metric.category];
  const Icon = config.icon;
  const progress = metric.target ? Math.min((metric.value / metric.target) * 100, 100) : 0;
  const TrendIcon = metric.trend === 'up' ? TrendingUp : TrendingDown;
  const trendColor = metric.trend === 'up' ? 'text-green-600' : metric.trend === 'down' ? 'text-red-600' : 'text-muted-foreground';
  
  // Calculate difference from target for tooltip
  const difference = metric.target ? metric.value - metric.target : 0;
  const differenceText = difference >= 0 
    ? `${Math.abs(difference)} above target`
    : `${Math.abs(difference)} below target`;

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="flex-shrink-0 min-w-[200px] p-4 bg-card border border-card-border rounded-lg hover-elevate transition-all duration-200 cursor-pointer" data-testid={`metric-chip-${metric.id}`}>
            
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Icon className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm font-medium text-muted-foreground truncate max-w-[120px]">{cleanMetricTitle(metric.title)}</span>
              </div>
              <div className={`flex items-center gap-1 ${trendColor}`}>
                <TrendIcon className="w-3 h-3" />
                <span className="text-xs font-medium">
                  {metric.trend === 'neutral' 
                    ? (metric.trendValue === 0 ? '—' : Math.round(metric.trendValue))
                    : Math.round(metric.trendValue)
                  }
                </span>
              </div>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="space-y-1 flex-1">
                <div className="text-2xl font-bold text-foreground">{formatValue(metric.value, metric.format)}</div>
                {metric.target && (
                  <div className="text-xs text-muted-foreground">
                    Target: {formatValue(metric.target, metric.format)}
                  </div>
                )}
              </div>
              {metric.target && (
                <CircularProgress 
                  value={progress} 
                  size="md" 
                  colorScheme="traffic-light"
                  className="ml-3"
                />
              )}
            </div>
          </div>
        </TooltipTrigger>
        <TooltipContent>
          <p className="font-medium">{metric.title}</p>
          {metric.target && (
            <p className="text-sm text-muted-foreground">
              {differenceText} • {Math.round(progress)}% complete
            </p>
          )}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

// Summary Row Component
function SummaryRow({ metrics }: { metrics: SalesMetric[] }) {
  const categories = Object.keys(categoryConfig) as Array<keyof typeof categoryConfig>;
  
  const summaries = categories.map(category => {
    const categoryMetrics = metrics.filter(m => m.category === category);
    if (categoryMetrics.length === 0) return null;
    
    const totalValue = categoryMetrics.reduce((sum, m) => sum + m.value, 0);
    const totalTarget = categoryMetrics.reduce((sum, m) => sum + (m.target || 0), 0);
    const avgProgress = totalTarget > 0 ? (totalValue / totalTarget) * 100 : 0;
    const config = categoryConfig[category];
    
    return {
      category,
      label: config.label,
      totalValue,
      totalTarget,
      avgProgress,
      format: categoryMetrics[0]?.format || 'number',
      color: config.textColor
    };
  }).filter((summary): summary is NonNullable<typeof summary> => summary !== null);

  if (summaries.length === 0) return null;

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6" data-testid="metrics-summary">
      {summaries.map((summary) => (
        <div key={summary.category} className="text-center">
          <Badge variant="secondary" className="w-full py-2">
            <div className="flex flex-col items-center gap-1">
              <span className="text-xs font-medium">{summary.label}</span>
              <span className="text-sm font-bold">
                {formatValue(summary.totalValue, summary.format)}
                {summary.totalTarget > 0 && (
                  <span className="text-xs text-muted-foreground ml-1">
                    /{formatValue(summary.totalTarget, summary.format)}
                  </span>
                )}
              </span>
              {summary.totalTarget > 0 && (
                <span className={`text-xs font-medium ${summary.color}`}>
                  ({Math.round(summary.avgProgress)}%)
                </span>
              )}
            </div>
          </Badge>
        </div>
      ))}
    </div>
  );
}

// Table View Component
function MetricsTable({ metrics }: { metrics: SalesMetric[] }) {
  const categories = Object.keys(categoryConfig) as Array<keyof typeof categoryConfig>;
  
  return (
    <div className="space-y-6" data-testid="metrics-table">
      {categories.map(category => {
        const categoryMetrics = metrics.filter(m => m.category === category);
        if (categoryMetrics.length === 0) return null;
        
        const config = categoryConfig[category];
        
        return (
          <div key={category}>
            <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
              <config.icon className="w-5 h-5" />
              {config.label}
            </h3>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Metric</TableHead>
                  <TableHead>Current</TableHead>
                  <TableHead>Target</TableHead>
                  <TableHead>Progress</TableHead>
                  <TableHead>Goal Pace</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {categoryMetrics.map(metric => {
                  const progress = metric.target ? (metric.value / metric.target) * 100 : 0;
                  const TrendIcon = metric.trend === 'up' ? TrendingUp : TrendingDown;
                  const trendColor = metric.trend === 'up' ? 'text-green-600' : metric.trend === 'down' ? 'text-red-600' : 'text-muted-foreground';
                  
                  return (
                    <TableRow key={metric.id} data-testid={`metric-row-${metric.id}`} className="hover-elevate transition-all duration-200 cursor-pointer border-b border-border/50 group">
                      <TableCell className="font-medium py-4">
                        <div className="flex items-center gap-3">
                          <config.icon className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors" />
                          <span className="text-base group-hover:text-foreground transition-colors">{cleanMetricTitle(metric.title)}</span>
                        </div>
                      </TableCell>
                      <TableCell className="py-4">
                        <span className="text-xl font-bold text-foreground">{formatValue(metric.value, metric.format)}</span>
                      </TableCell>
                      <TableCell className="py-4">
                        <span className="text-base font-medium text-muted-foreground">{metric.target ? formatValue(metric.target, metric.format) : '—'}</span>
                      </TableCell>
                      <TableCell className="py-4">
                        {metric.target ? (
                          <div className="flex items-center gap-3">
                            <CircularProgress 
                              value={progress} 
                              size="sm" 
                              colorScheme="traffic-light"
                            />
                          </div>
                        ) : '—'}
                      </TableCell>
                      <TableCell className="py-4">
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div className={`flex items-center gap-2 ${trendColor} cursor-pointer`}>
                                <TrendIcon className="w-4 h-4" />
                                <span className="text-sm font-medium">
                                  {metric.trend === 'neutral' 
                                    ? (metric.trendValue === 0 ? '0%' : `${Math.round(metric.trendValue)}%`)
                                    : `${Math.round(metric.trendValue)}%`
                                  }
                                </span>
                              </div>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Goal pace indicator</p>
                              <p className="text-xs text-muted-foreground">
                                {metric.target ? `${Math.abs(metric.value - metric.target)} ${metric.value >= metric.target ? 'above' : 'below'} target` : 'No target set'}
                              </p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        );
      })}
    </div>
  );
}

// View Type Filter Component
function ViewTypeFilter({ filterType, onFilterChange }: { filterType: FilterType; onFilterChange: (type: FilterType) => void }) {
  return (
    <div className="w-fit relative border dark:border-brand-primary/20 border-brand-primary/30 rounded-full flex gap-1 items-center justify-center p-2 backdrop-blur-2xl bg-white/80 dark:bg-background/80" data-testid="metrics-filter-toggle">
      <button
        onClick={() => onFilterChange('services')}
        className={`flex items-center gap-2 px-3 py-2 rounded-full text-sm font-medium transition-all ${
          filterType === 'services'
            ? 'bg-brand-primary/20 text-brand-primary border border-brand-primary/30'
            : 'hover:bg-muted/50 text-muted-foreground hover:text-foreground'
        }`}
        data-testid="filter-services"
      >
        <DollarSign className="w-4 h-4" />
        <span className="hidden sm:inline">Bellagala</span>
      </button>
      <button
        onClick={() => onFilterChange('venues')}
        className={`flex items-center gap-2 px-3 py-2 rounded-full text-sm font-medium transition-all ${
          filterType === 'venues'
            ? 'bg-brand-primary/20 text-brand-primary border border-brand-primary/30'
            : 'hover:bg-muted/50 text-muted-foreground hover:text-foreground'
        }`}
        data-testid="filter-venues"
      >
        <Target className="w-4 h-4" />
        <span className="hidden sm:inline">Venues</span>
      </button>
    </div>
  );
}

// Year Filter Component
function YearFilter({ activeYear, onYearChange, availableYears }: { activeYear: number | null; onYearChange: (year: number | null) => void; availableYears: number[] }) {
  if (availableYears.length === 0) return null;
  
  return (
    <div className="w-fit relative border dark:border-brand-primary/20 border-brand-primary/30 rounded-full flex gap-1 items-center justify-center p-2 backdrop-blur-2xl bg-white/80 dark:bg-background/80" data-testid="metrics-year-filter">
      <button
        onClick={() => onYearChange(null)}
        className={`flex items-center gap-2 px-3 py-2 rounded-full text-sm font-medium transition-all ${
          activeYear === null
            ? 'bg-brand-primary/20 text-brand-primary border border-brand-primary/30'
            : 'hover:bg-muted/50 text-muted-foreground hover:text-foreground'
        }`}
        data-testid="filter-year-all"
      >
        <Calendar className="w-4 h-4" />
        <span className="hidden sm:inline">All Years</span>
      </button>
      {availableYears.map((year) => (
        <button
          key={year}
          onClick={() => onYearChange(year)}
          className={`flex items-center gap-2 px-3 py-2 rounded-full text-sm font-medium transition-all ${
            activeYear === year
              ? 'bg-brand-primary/20 text-brand-primary border border-brand-primary/30'
              : 'hover:bg-muted/50 text-muted-foreground hover:text-foreground'
          }`}
          data-testid={`filter-year-${year}`}
        >
          {year}
        </button>
      ))}
    </div>
  );
}

// View Toggle Component (removed cards option)
function ViewToggle({ viewMode, onViewChange }: { viewMode: ViewMode; onViewChange: (mode: ViewMode) => void }) {
  return (
    <div className="w-fit relative border dark:border-brand-primary/20 border-brand-primary/30 rounded-full flex gap-1 items-center justify-center p-2 backdrop-blur-2xl bg-white/80 dark:bg-background/80" data-testid="metrics-view-toggle">
      <button
        onClick={() => onViewChange('compact')}
        className={`flex items-center gap-2 px-3 py-2 rounded-full text-sm font-medium transition-all ${
          viewMode === 'compact'
            ? 'bg-brand-primary/20 text-brand-primary border border-brand-primary/30'
            : 'hover:bg-muted/50 text-muted-foreground hover:text-foreground'
        }`}
        data-testid="toggle-compact"
      >
        <Rows className="w-4 h-4" />
        <span className="hidden sm:inline">Compact</span>
      </button>
      <button
        onClick={() => onViewChange('table')}
        className={`flex items-center gap-2 px-3 py-2 rounded-full text-sm font-medium transition-all ${
          viewMode === 'table'
            ? 'bg-brand-primary/20 text-brand-primary border border-brand-primary/30'
            : 'hover:bg-muted/50 text-muted-foreground hover:text-foreground'
        }`}
        data-testid="toggle-table"
      >
        <List className="w-4 h-4" />
        <span className="hidden sm:inline">Table</span>
      </button>
    </div>
  );
}

// Main SalesMetrics Component
export default function SalesMetrics({ metrics }: SalesMetricsProps) {
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    // Smart default: compact on mobile, table on desktop
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('metrics-view-mode') as ViewMode;
      if (saved && ['compact', 'table'].includes(saved)) {
        return saved;
      }
      return window.innerWidth < 768 ? 'compact' : 'table';
    }
    return 'compact';
  });

  const [filterType, setFilterType] = useState<FilterType>('services');
  const [activeYear, setActiveYear] = useState<number | null>(null);

  useEffect(() => {
    localStorage.setItem('metrics-view-mode', viewMode);
  }, [viewMode]);

  // Extract years from metrics and enhance metrics with year data
  const metricsWithYears = metrics.map(metric => ({
    ...metric,
    year: metric.year ?? (extractYearFromTitle(metric.title) ?? undefined)
  }));

  // Fixed available years: 2025 and 2026
  const availableYears = [2025, 2026]; // 2025 first, then 2026

  // Filter metrics based on selected type and year
  const filteredMetrics = metricsWithYears.filter(metric => {
    // Filter by category/type
    const categoryMatch = filterType === 'services' 
      ? (metric.category === 'bookings' || metric.category === 'leads')
      : (metric.category === 'revenue' || metric.category === 'performance');
    
    // Filter by year (if year filter is active)
    const yearMatch = activeYear === null || metric.year === activeYear;
    
    return categoryMatch && yearMatch;
  });

  if (metrics.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <Target className="w-12 h-12 mx-auto mb-3 opacity-50" />
        <p>No metrics data available</p>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="sales-metrics">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Sales Performance</h2>
        <ViewToggle viewMode={viewMode} onViewChange={setViewMode} />
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <ViewTypeFilter filterType={filterType} onFilterChange={setFilterType} />
          <YearFilter 
            activeYear={activeYear} 
            onYearChange={setActiveYear} 
            availableYears={availableYears} 
          />
        </div>
      </div>

      <SalesKPICards metrics={filteredMetrics} className="mb-8" />

      {viewMode === 'compact' && (
        <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide" data-testid="metrics-compact">
          {filteredMetrics.map(metric => (
            <CompactMetricChip key={metric.id} metric={metric} />
          ))}
        </div>
      )}

      {viewMode === 'table' && <MetricsTable metrics={filteredMetrics} />}
    </div>
  );
}