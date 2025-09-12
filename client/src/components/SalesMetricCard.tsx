import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { TrendingUp, TrendingDown, DollarSign, Users, Target } from 'lucide-react';

export interface SalesMetric {
  id: string;
  title: string;
  value: number;
  target?: number;
  format: 'currency' | 'number' | 'percentage';
  trend: 'up' | 'down' | 'neutral';
  trendValue: number;
  description?: string;
  category: 'revenue' | 'bookings' | 'leads' | 'performance';
}

interface SalesMetricCardProps {
  metric: SalesMetric;
}

const categoryConfig = {
  revenue: {
    icon: DollarSign,
    gradient: 'bg-gradient-to-br from-green-500 to-emerald-600',
    bgLight: 'bg-green-50',
    textColor: 'text-green-900'
  },
  bookings: {
    icon: Target,
    gradient: 'bg-gradient-to-br from-blue-500 to-cyan-600',
    bgLight: 'bg-blue-50',
    textColor: 'text-blue-900'
  },
  leads: {
    icon: Users,
    gradient: 'bg-gradient-to-br from-purple-500 to-violet-600',
    bgLight: 'bg-purple-50',
    textColor: 'text-purple-900'
  },
  performance: {
    icon: TrendingUp,
    gradient: 'bg-gradient-to-br from-orange-500 to-red-600',
    bgLight: 'bg-orange-50',
    textColor: 'text-orange-900'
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

export default function SalesMetricCard({ metric }: SalesMetricCardProps) {
  const config = categoryConfig[metric.category];
  const Icon = config.icon;
  const progress = metric.target ? (metric.value / metric.target) * 100 : 0;
  const TrendIcon = metric.trend === 'up' ? TrendingUp : TrendingDown;
  const trendColor = metric.trend === 'up' ? 'text-green-600' : 'text-red-600';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
    >
      <Card className="min-h-[300px] bg-card hover:bg-card/80 border-card-border shadow-md hover:shadow-lg transition-all duration-300">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className={`p-3 rounded-lg ${config.gradient} shadow-lg`}>
              <Icon className="w-6 h-6 text-white" />
            </div>
            {metric.trend !== 'neutral' && (
              <div className={`flex items-center gap-1 ${trendColor}`}>
                <TrendIcon className="w-4 h-4" />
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
                <span className="font-medium">{Math.round(progress)}%</span>
              </div>
              <Progress 
                value={Math.min(progress, 100)} 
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
    </motion.div>
  );
}