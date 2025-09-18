import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye } from 'lucide-react';
import { useHeadlineViews } from '@/hooks/useWebSocket';
import { cn } from '@/lib/utils';

export interface VisitorCounterProps {
  views: number;
  headlineId: string;
  className?: string;
  variant?: 'default' | 'overlay' | 'minimal';
  showIcon?: boolean;
  size?: 'sm' | 'default' | 'lg';
}

function formatViewCount(views: number): string {
  if (views < 1000) {
    return views.toString();
  } else if (views < 1000000) {
    return `${(views / 1000).toFixed(1)}k`.replace('.0k', 'k');
  } else {
    return `${(views / 1000000).toFixed(1)}M`.replace('.0M', 'M');
  }
}

export function VisitorCounter({ 
  views: initialViews, 
  headlineId, 
  className,
  variant = 'default',
  showIcon = true,
  size = 'default'
}: VisitorCounterProps) {
  // Use WebSocket hook for real-time updates
  const { views: liveViews, isConnected } = useHeadlineViews({ 
    headlineId,
    autoSubscribe: true 
  });
  
  // Use live views if available, otherwise fall back to initial views
  const currentViews = liveViews !== null ? liveViews : initialViews;
  const [displayedViews, setDisplayedViews] = useState(currentViews);
  const [prevViews, setPrevViews] = useState(currentViews);

  // Smooth number transitions
  useEffect(() => {
    if (currentViews !== prevViews) {
      const increment = currentViews > prevViews ? 1 : -1;
      const steps = Math.abs(currentViews - prevViews);
      const duration = Math.min(steps * 50, 1000); // Max 1 second animation
      const stepDuration = duration / steps;

      let currentStep = 0;
      const timer = setInterval(() => {
        currentStep++;
        setDisplayedViews(prevViews + (increment * currentStep));
        
        if (currentStep >= steps) {
          clearInterval(timer);
          setDisplayedViews(currentViews);
        }
      }, stepDuration);

      setPrevViews(currentViews);
      
      return () => clearInterval(timer);
    }
  }, [currentViews, prevViews]);

  const sizeClasses = {
    sm: 'text-xs',
    default: 'text-sm',
    lg: 'text-base'
  };

  const iconSizeClasses = {
    sm: 'w-3 h-3',
    default: 'w-4 h-4',
    lg: 'w-5 h-5'
  };

  const baseClasses = cn(
    'inline-flex items-center gap-1.5 font-medium transition-all duration-200',
    sizeClasses[size]
  );

  const variantClasses = {
    default: cn(
      'text-muted-foreground hover:text-foreground',
      'p-2 rounded-md hover-elevate',
      'border-0 bg-transparent'
    ),
    overlay: cn(
      'text-white/90 hover:text-white',
      'p-2 bg-black/40 hover:bg-black/60 backdrop-blur-sm',
      'border border-white/20 rounded-md'
    ),
    minimal: cn(
      'text-muted-foreground hover:text-foreground',
      'p-1'
    )
  };

  return (
    <div
      className={cn(baseClasses, variantClasses[variant], className)}
      data-testid={`text-views-${headlineId}`}
    >
      {showIcon && (
        <Eye 
          className={cn(
            iconSizeClasses[size],
            'flex-shrink-0',
            // Add a subtle pulse animation when connected and receiving updates
            isConnected && liveViews !== null && 'animate-pulse duration-1000'
          )}
          aria-hidden="true"
        />
      )}
      
      <AnimatePresence mode="wait">
        <motion.span
          key={displayedViews}
          initial={{ opacity: 0, y: -10, scale: 0.8 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.8 }}
          transition={{ 
            duration: 0.3,
            ease: [0.4, 0.0, 0.2, 1]
          }}
          className="tabular-nums"
        >
          {formatViewCount(displayedViews)}
        </motion.span>
      </AnimatePresence>
      
      {/* Connection status indicator (only visible when disconnected) */}
      {!isConnected && (
        <div 
          className="w-1.5 h-1.5 rounded-full bg-yellow-500 animate-pulse flex-shrink-0"
          title="Reconnecting..."
          aria-label="Reconnecting to live updates"
        />
      )}
    </div>
  );
}

export default VisitorCounter;