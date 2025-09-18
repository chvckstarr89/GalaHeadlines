import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, TrendingDown, DollarSign, Users, Target, LayoutGrid, List, Rows } from 'lucide-react';
import type { SalesMetric } from './SalesMetricCard';

type ViewMode = 'compact' | 'table' | 'cards';

interface SalesMetricsProps {
  metrics: SalesMetric[];
}

const categoryConfig = {
  revenue: {
    icon: DollarSign,
    gradient: 'bg-gradient-to-br from-dept-sales to-emerald-600',
    bgLight: 'bg-dept-sales/5',
    textColor: 'text-dept-sales',
    label: 'Revenue'
  },
  bookings: {
    icon: Target,
    gradient: 'bg-gradient-to-br from-dept-marketing to-cyan-600',
    bgLight: 'bg-dept-marketing/5',
    textColor: 'text-dept-marketing',
    label: 'Bookings'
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

// Compact KPI Strip Component
function CompactMetricChip({ metric }: { metric: SalesMetric }) {
  const config = categoryConfig[metric.category];
  const Icon = config.icon;
  const progress = metric.target ? Math.min((metric.value / metric.target) * 100, 100) : 0;
  const TrendIcon = metric.trend === 'up' ? TrendingUp : TrendingDown;
  const trendColor = metric.trend === 'up' ? 'text-green-600' : metric.trend === 'down' ? 'text-red-600' : 'text-muted-foreground';

  return (
    <div className="flex-shrink-0 min-w-[200px] p-3 bg-card border border-card-border rounded-lg hover-elevate" data-testid={`metric-chip-${metric.id}`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className={`p-1.5 rounded ${config.gradient}`}>
            <Icon className="w-3 h-3 text-white" />
          </div>
          <span className="text-xs font-medium text-muted-foreground truncate max-w-[100px]">{metric.title}</span>
        </div>
        {metric.trend !== 'neutral' && (
          <div className={`flex items-center gap-0.5 ${trendColor}`}>
            <TrendIcon className="w-3 h-3" />
            <span className="text-xs">{Math.round(metric.trendValue)}</span>
          </div>
        )}
      </div>
      
      <div className="space-y-1">
        <div className="text-lg font-bold text-foreground">{formatValue(metric.value, metric.format)}</div>
        {metric.target && (
          <>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>vs {formatValue(metric.target, metric.format)}</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <div className="w-full bg-muted rounded-full h-1">
              <div 
                className="h-1 rounded-full bg-gradient-to-r from-blue-500 to-green-500" 
                style={{ width: `${progress}%` }}
              />
            </div>
          </>
        )}
      </div>
    </div>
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
                  <TableHead>Trend</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {categoryMetrics.map(metric => {
                  const progress = metric.target ? (metric.value / metric.target) * 100 : 0;
                  const TrendIcon = metric.trend === 'up' ? TrendingUp : TrendingDown;
                  const trendColor = metric.trend === 'up' ? 'text-green-600' : metric.trend === 'down' ? 'text-red-600' : 'text-muted-foreground';
                  
                  return (
                    <TableRow key={metric.id} data-testid={`metric-row-${metric.id}`}>
                      <TableCell className="font-medium">{metric.title}</TableCell>
                      <TableCell>{formatValue(metric.value, metric.format)}</TableCell>
                      <TableCell>{metric.target ? formatValue(metric.target, metric.format) : '—'}</TableCell>
                      <TableCell>
                        {metric.target ? (
                          <div className="flex items-center gap-2">
                            <div className="w-16 bg-muted rounded-full h-2">
                              <div 
                                className="h-2 rounded-full bg-gradient-to-r from-blue-500 to-green-500" 
                                style={{ width: `${Math.min(progress, 100)}%` }}
                              />
                            </div>
                            <span className="text-sm">{Math.round(progress)}%</span>
                          </div>
                        ) : '—'}
                      </TableCell>
                      <TableCell>
                        {metric.trend !== 'neutral' && (
                          <div className={`flex items-center gap-1 ${trendColor}`}>
                            <TrendIcon className="w-4 h-4" />
                            <span className="text-sm">{formatValue(metric.trendValue, metric.format)}</span>
                          </div>
                        )}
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

// View Toggle Component
function ViewToggle({ viewMode, onViewChange }: { viewMode: ViewMode; onViewChange: (mode: ViewMode) => void }) {
  return (
    <div className="flex items-center gap-1 p-1 bg-muted rounded-lg" data-testid="metrics-view-toggle">
      <Button
        variant={viewMode === 'compact' ? 'default' : 'ghost'}
        size="sm"
        onClick={() => onViewChange('compact')}
        className="text-xs"
        data-testid="toggle-compact"
      >
        <Rows className="w-3 h-3 mr-1" />
        Compact
      </Button>
      <Button
        variant={viewMode === 'table' ? 'default' : 'ghost'}
        size="sm"
        onClick={() => onViewChange('table')}
        className="text-xs"
        data-testid="toggle-table"
      >
        <List className="w-3 h-3 mr-1" />
        Table
      </Button>
      <Button
        variant={viewMode === 'cards' ? 'default' : 'ghost'}
        size="sm"
        onClick={() => onViewChange('cards')}
        className="text-xs"
        data-testid="toggle-cards"
      >
        <LayoutGrid className="w-3 h-3 mr-1" />
        Cards
      </Button>
    </div>
  );
}

// Main SalesMetrics Component
export default function SalesMetrics({ metrics }: SalesMetricsProps) {
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    // Smart default: compact on mobile, table on desktop
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('metrics-view-mode') as ViewMode;
      if (saved && ['compact', 'table', 'cards'].includes(saved)) {
        return saved;
      }
      return window.innerWidth < 768 ? 'compact' : 'table';
    }
    return 'compact';
  });

  useEffect(() => {
    localStorage.setItem('metrics-view-mode', viewMode);
  }, [viewMode]);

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

      <SummaryRow metrics={metrics} />

      {viewMode === 'compact' && (
        <div className="flex gap-3 overflow-x-auto pb-2" data-testid="metrics-compact">
          {metrics.map(metric => (
            <CompactMetricChip key={metric.id} metric={metric} />
          ))}
        </div>
      )}

      {viewMode === 'table' && <MetricsTable metrics={metrics} />}

      {viewMode === 'cards' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="metrics-cards">
          {metrics.map(metric => (
            <div key={metric.id}>
              <Card className="min-h-[300px] bg-card hover-elevate border-card-border shadow-md transition-all duration-300">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className={`p-3 rounded-lg ${categoryConfig[metric.category].gradient} shadow-lg`}>
                      {(() => {
                        const IconComponent = categoryConfig[metric.category].icon;
                        return <IconComponent className="w-6 h-6 text-white" />;
                      })()}
                    </div>
                    {metric.trend !== 'neutral' && (
                      <div className={`flex items-center gap-1 ${metric.trend === 'up' ? 'text-green-600' : 'text-red-600'}`}>
                        {metric.trend === 'up' ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                        <span className="text-sm font-medium">
                          {formatValue(metric.trendValue, metric.format)}
                        </span>
                      </div>
                    )}
                  </div>
                  <CardTitle className="text-lg font-semibold text-card-foreground mt-3">
                    {metric.title}
                  </CardTitle>
                </CardHeader>
                
                <CardContent className="space-y-4">
                  <div>
                    <div className="text-3xl font-bold text-foreground mb-1">
                      {formatValue(metric.value, metric.format)}
                    </div>
                    {metric.description && (
                      <p className="text-sm text-muted-foreground">
                        {metric.description}
                      </p>
                    )}
                  </div>

                  {metric.target && (
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Progress</span>
                        <span className="font-medium">{Math.round((metric.value / metric.target) * 100)}%</span>
                      </div>
                      <Progress 
                        value={Math.min((metric.value / metric.target) * 100, 100)} 
                        className="h-2"
                      />
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>Current: {formatValue(metric.value, metric.format)}</span>
                        <span>Target: {formatValue(metric.target, metric.format)}</span>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}