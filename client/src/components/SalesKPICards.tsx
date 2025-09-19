import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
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
  totalTargets: number;
}

function calculateKPIs(metrics: SalesMetric[]): KPIData {
  if (metrics.length === 0) {
    return {
      totalDeals: 0,
      averagePerformance: 0,
      topPerformer: null,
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
  
  return {
    totalDeals,
    averagePerformance,
    topPerformer: topPerformer ? {
      name: topPerformer.title,
      percentage: (topPerformer.value / topPerformer.target!) * 100
    } : null,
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
    <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6 mb-8 ${className || ''}`} data-testid="sales-kpi-cards">
      {/* Total Deals */}
      <Card className="hover-elevate transition-all duration-200 min-h-[160px]">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold text-muted-foreground">
            Total Deals
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-2">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-3xl font-bold text-foreground mb-2">
                {formatValue(kpis.totalDeals, primaryFormat)}
              </div>
              <div className="text-sm text-muted-foreground">
                Target: {formatValue(kpis.totalTargets, primaryFormat)}
              </div>
            </div>
            <CircularProgress 
              value={kpis.totalTargets > 0 ? (kpis.totalDeals / kpis.totalTargets) * 100 : 0} 
              size="lg" 
              colorScheme="traffic-light"
            />
          </div>
        </CardContent>
      </Card>

      {/* Average Performance */}
      <Card className="hover-elevate transition-all duration-200 min-h-[160px]">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold text-muted-foreground">
            Average Performance
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-2">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-3xl font-bold text-foreground mb-2">
                {Math.round(kpis.averagePerformance)}%
              </div>
              <div className="text-sm text-muted-foreground">
                Across {metrics.filter(m => m.target && m.target > 0).length} metrics
              </div>
            </div>
            <CircularProgress 
              value={kpis.averagePerformance} 
              size="lg" 
              colorScheme="traffic-light"
            />
          </div>
        </CardContent>
      </Card>

      {/* Top Performer */}
      <Card className="hover-elevate transition-all duration-200 min-h-[160px] md:col-span-2">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold text-muted-foreground">
            Top Performer
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-2">
          <div className="flex items-center justify-between">
            <div className="flex-1 min-w-0">
              {kpis.topPerformer ? (
                <>
                  <div className="text-3xl font-bold text-foreground mb-2">
                    {Math.round(kpis.topPerformer.percentage)}%
                  </div>
                  <div className="text-sm text-muted-foreground truncate" title={kpis.topPerformer.name}>
                    {kpis.topPerformer.name}
                  </div>
                </>
              ) : (
                <>
                  <div className="text-3xl font-bold text-muted-foreground mb-2">—</div>
                  <div className="text-sm text-muted-foreground">No data</div>
                </>
              )}
            </div>
            {kpis.topPerformer && (
              <CircularProgress 
                value={kpis.topPerformer.percentage} 
                size="lg" 
                colorScheme="traffic-light"
              />
            )}
          </div>
        </CardContent>
      </Card>

    </div>
  );
}