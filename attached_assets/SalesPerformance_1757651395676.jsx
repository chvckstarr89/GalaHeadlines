import React, { useState, useEffect, useMemo } from 'react';
import { SalesSection } from '@/api/entities';
import { WeekPeriod } from '@/api/entities';
import { motion } from 'framer-motion';
import { DollarSign, Goal, Users, TrendingUp } from 'lucide-react';

const StatCard = ({ icon: Icon, label, value, target, colorClass }) => {
  const isCurrency = label.includes('Revenue');
  const percentage = target > 0 ? (value / target) * 100 : 0;
  
  const formatValue = (val) => {
    if (isCurrency) {
      return `$${Number(val).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
    }
    return val.toLocaleString('en-US');
  };

  return (
    <motion.div
      className="bg-white/50 backdrop-blur-sm p-4 rounded-xl flex-1 min-w-[150px] shadow-sm"
      whileHover={{ y: -5, transition: { duration: 0.2 } }}
    >
      <div className="flex items-start justify-between">
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${colorClass}`}>
          <Icon className="w-5 h-5 text-white" />
        </div>
      </div>
      <div className="mt-2">
        <p className="font-futura text-xs text-gray-500 uppercase tracking-wider">{label}</p>
        <p className="font-tiemann text-2xl text-[var(--brand-charcoal)] mt-1">{formatValue(value)}</p>
      </div>
      {target > 0 && (
        <div className="mt-2">
          <div className="flex justify-between items-center text-xs text-gray-500 mb-1">
            <span>Progress</span>
            <span>{Math.round(percentage)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-1.5">
            <motion.div
              className={`h-1.5 rounded-full ${colorClass}`}
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(percentage, 100)}%` }}
              transition={{ duration: 1, ease: "easeOut" }}
            />
          </div>
          <p className="text-right text-xs text-gray-400 mt-1">Target: {formatValue(target)}</p>
        </div>
      )}
    </motion.div>
  );
};


export default function SalesPerformance() {
  const [salesData, setSalesData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeWeekId, setActiveWeekId] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const currentWeek = await WeekPeriod.filter({ current: true }, '-start_date', 1);
        if (currentWeek.length > 0) {
          const weekId = currentWeek[0].id;
          setActiveWeekId(weekId);
          const data = await SalesSection.filter({ week_period_id: weekId });
          setSalesData(data);
        }
      } catch (error) {
        console.error("Error fetching sales data:", error);
      }
      setLoading(false);
    };

    fetchData();
  }, []);

  const stats = useMemo(() => {
    if (salesData.length === 0) return [];
    
    // Assuming one sales section per week for simplicity
    const data = salesData[0];
    
    return [
      {
        icon: DollarSign,
        label: 'Services Revenue',
        value: data?.services_revenue || 0,
        target: data?.services_revenue_goal || 0,
        colorClass: 'bg-gradient-to-r from-[var(--brand-blush)] to-[var(--brand-coral)]',
      },
      {
        icon: Goal,
        label: 'Venue Bookings',
        value: data?.venue_bookings || 0,
        target: data?.venue_bookings_goal || 0,
        colorClass: 'bg-gradient-to-r from-[var(--brand-teal)] to-[var(--brand-teal-dark)]',
      },
      {
        icon: Users,
        label: 'New Leads',
        value: data?.new_leads || 0,
        target: 0, // No goal for leads
        colorClass: 'bg-gradient-to-r from-gray-500 to-gray-700',
      },
    ];
  }, [salesData]);

  if (loading) {
    return <div className="text-center p-8">Loading sales data...</div>;
  }

  if (stats.length === 0) {
    return <div className="text-center p-8 text-sm text-gray-500">No sales data available for this period.</div>;
  }

  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <TrendingUp className="w-5 h-5 text-[var(--brand-blush)]" />
        <h3 className="font-tiemann text-xl text-[var(--brand-charcoal)]">Weekly Sales Performance</h3>
      </div>
      <div className="flex flex-col sm:flex-row gap-4">
        {stats.map((stat, index) => (
          <StatCard key={index} {...stat} />
        ))}
      </div>
    </div>
  );
}