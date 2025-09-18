import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, Target, AlertTriangle, Trophy } from 'lucide-react';
import CircularProgress from '@/components/ui/circular-progress';
import type { SalesMetric } from './SalesMetricCard';

interface SalesKPICardsProps {
  metrics: SalesMetric[];
  className?: string;
}

interface KPIData {
  totalDeals: number;
  averagePerformance: number;
  topPerformer: {
    name: string;
    percentage: number;
  } | null;
  dealsAtRisk: number;
  totalTargets: number;
}

function calculateKPIs(metrics: SalesMetric[]): KPIData {
  if (metrics.length === 0) {
    return {
      totalDeals: 0,
      averagePerformance: 0,
      topPerformer: null,
      dealsAtRisk: 0,
      totalTargets: 0
    };
  }

  // Calculate total deals (sum of current values)
  const totalDeals = metrics.reduce((sum, metric) => sum + metric.value, 0);
  
  // Calculate total targets
  const totalTargets = metrics.reduce((sum, metric) => sum + (metric.target || 0), 0);
  
  // Calculate metrics with valid targets for percentage calculations
  const metricsWithTargets = metrics.filter(m => m.target && m.target > 0);
  
  // Calculate average performance
  const averagePerformance = metricsWithTargets.length > 0
    ? metricsWithTargets.reduce((sum, metric) => {
        const percentage = (metric.value / metric.target!) * 100;
        return sum + percentage;
      }, 0) / metricsWithTargets.length
    : 0;
  
  // Find top performer
  const topPerformer = metricsWithTargets.length > 0
    ? metricsWithTargets.reduce((best, metric) => {
        const percentage = (metric.value / metric.target!) * 100;
        const bestPercentage = best ? (best.value / best.target!) * 100 : -1;
        return percentage > bestPercentage ? metric : best;
      }, null as SalesMetric | null)
    : null;
  
  // Count deals at risk (performance < 80%)
  const dealsAtRisk = metricsWithTargets.filter(metric => {
    const percentage = (metric.value / metric.target!) * 100;
    return percentage < 80;
  }).length;

  return {
    totalDeals,
    averagePerformance,
    topPerformer: topPerformer ? {
      name: topPerformer.title,
      percentage: (topPerformer.value / topPerformer.target!) * 100
    } : null,
    dealsAtRisk,
    totalTargets
  };
}

function formatValue(value: number, format: string) {
  switch (format) {
    case 'currency':
      return `$${value.toLocaleString()}`;
    case 'percentage':
      return `${value}%`;
    default:
      return value.toLocaleString();
  }
}

export default function SalesKPICards({ metrics, className }: SalesKPICardsProps) {
  const kpis = calculateKPIs(metrics);
  
  // Determine the primary format for display (use the most common format)
  const formatCounts = metrics.reduce((acc, metric) => {
    acc[metric.format] = (acc[metric.format] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const primaryFormat = Object.entries(formatCounts).reduce((a, b) => 
    formatCounts[a[0]] > formatCounts[b[0]] ? a : b
  )?.[0] || 'number';

  return (
    <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6 ${className || ''}`} data-testid="sales-kpi-cards">
      {/* Total Deals */}
      <Card className="hover-elevate transition-all duration-200">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Total Deals
          </CardTitle>
          <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/20 rounded-lg flex items-center justify-center">
            <Target className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold text-foreground mb-1">
                {formatValue(kpis.totalDeals, primaryFormat)}
              </div>
              <div className="text-xs text-muted-foreground">
                Target: {formatValue(kpis.totalTargets, primaryFormat)}
              </div>
            </div>
            <CircularProgress 
              value={kpis.totalTargets > 0 ? (kpis.totalDeals / kpis.totalTargets) * 100 : 0} 
              size="md" 
              colorScheme="traffic-light"
            />
          </div>
        </CardContent>
      </Card>

      {/* Average Performance */}
      <Card className="hover-elevate transition-all duration-200">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Average Performance
          </CardTitle>
          <div className="w-10 h-10 bg-green-100 dark:bg-green-900/20 rounded-lg flex items-center justify-center">
            <TrendingUp className="w-5 h-5 text-green-600 dark:text-green-400" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold text-foreground mb-1">
                {Math.round(kpis.averagePerformance)}%
              </div>
              <div className="text-xs text-muted-foreground">
                Across {metrics.filter(m => m.target && m.target > 0).length} metrics
              </div>
            </div>
            <CircularProgress 
              value={kpis.averagePerformance} 
              size="md" 
              colorScheme="traffic-light"
            />
          </div>
        </CardContent>
      </Card>

      {/* Top Performer */}
      <Card className="hover-elevate transition-all duration-200">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Top Performer
          </CardTitle>
          <div className="w-10 h-10 bg-yellow-100 dark:bg-yellow-900/20 rounded-lg flex items-center justify-center">
            <Trophy className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="flex-1 min-w-0">
              {kpis.topPerformer ? (
                <>
                  <div className="text-2xl font-bold text-foreground mb-1">
                    {Math.round(kpis.topPerformer.percentage)}%
                  </div>
                  <div className="text-xs text-muted-foreground truncate" title={kpis.topPerformer.name}>
                    {kpis.topPerformer.name}
                  </div>
                </>
              ) : (
                <>
                  <div className="text-2xl font-bold text-muted-foreground mb-1">—</div>
                  <div className="text-xs text-muted-foreground">No data</div>
                </>
              )}
            </div>
            {kpis.topPerformer && (
              <CircularProgress 
                value={kpis.topPerformer.percentage} 
                size="md" 
                colorScheme="traffic-light"
              />
            )}
          </div>
        </CardContent>
      </Card>

      {/* Deals at Risk */}
      <Card className="hover-elevate transition-all duration-200">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Deals at Risk
          </CardTitle>
          <div className="w-10 h-10 bg-red-100 dark:bg-red-900/20 rounded-lg flex items-center justify-center">
            <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold text-foreground mb-1">
                {kpis.dealsAtRisk}
              </div>
              <div className="text-xs text-muted-foreground">
                Below 80% target
              </div>
            </div>
            <div className="text-right">
              <Badge 
                variant={kpis.dealsAtRisk > 0 ? "destructive" : "secondary"}
                className="text-xs"
              >
                {kpis.dealsAtRisk > 0 ? 'Action Needed' : 'All Good'}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}