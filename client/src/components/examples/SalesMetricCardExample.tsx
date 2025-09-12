import SalesMetricCard, { type SalesMetric } from '../SalesMetricCard';

const mockMetric: SalesMetric = {
  id: '1',
  title: 'Monthly Revenue',
  value: 85000,
  target: 100000,
  format: 'currency',
  trend: 'up',
  trendValue: 12,
  description: 'Revenue from all services this month',
  category: 'revenue'
};

export default function SalesMetricCardExample() {
  return (
    <div className="p-4 max-w-sm">
      <SalesMetricCard metric={mockMetric} />
    </div>
  );
}