import { cn } from "@/lib/utils";

interface CircularProgressProps {
  value: number;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  strokeWidth?: number;
  className?: string;
  showPercentage?: boolean;
  colorScheme?: 'traffic-light' | 'gradient' | 'brand';
  children?: React.ReactNode;
}

const sizeConfig = {
  sm: { radius: 16, fontSize: 'text-xs', containerSize: 'w-12 h-12' },
  md: { radius: 24, fontSize: 'text-sm', containerSize: 'w-16 h-16' },
  lg: { radius: 32, fontSize: 'text-base', containerSize: 'w-20 h-20' },
  xl: { radius: 40, fontSize: 'text-lg', containerSize: 'w-24 h-24' }
};

function getTrafficLightColor(value: number): string {
  if (value >= 100) return 'stroke-green-500';
  if (value >= 80) return 'stroke-yellow-500';
  return 'stroke-red-500';
}

function getTrafficLightBgColor(value: number): string {
  if (value >= 100) return 'text-green-600';
  if (value >= 80) return 'text-yellow-600';
  return 'text-red-600';
}

function getGradientColor(value: number): string {
  // Smooth gradient from red to yellow to green
  if (value >= 100) return 'stroke-green-500';
  if (value >= 80) return 'stroke-yellow-500';
  if (value >= 60) return 'stroke-orange-500';
  return 'stroke-red-500';
}

export default function CircularProgress({
  value,
  size = 'md',
  strokeWidth = 3,
  className,
  showPercentage = true,
  colorScheme = 'traffic-light',
  children
}: CircularProgressProps) {
  const config = sizeConfig[size];
  const normalizedValue = Math.min(Math.max(value, 0), 100);
  
  const radius = config.radius;
  const circumference = 2 * Math.PI * radius;
  const strokeDasharray = circumference;
  const strokeDashoffset = circumference - (normalizedValue / 100) * circumference;
  
  // Determine stroke color based on color scheme
  let strokeColor = 'stroke-brand-primary';
  let textColor = 'text-foreground';
  
  if (colorScheme === 'traffic-light') {
    strokeColor = getTrafficLightColor(normalizedValue);
    textColor = getTrafficLightBgColor(normalizedValue);
  } else if (colorScheme === 'gradient') {
    strokeColor = getGradientColor(normalizedValue);
    textColor = 'text-foreground';
  }

  const svgSize = (radius + strokeWidth) * 2;
  const center = radius + strokeWidth;

  return (
    <div className={cn("relative inline-flex items-center justify-center", config.containerSize, className)}>
      <svg
        width={svgSize}
        height={svgSize}
        className="transform -rotate-90"
        data-testid="circular-progress-svg"
        role="img"
        aria-label={`Progress: ${Math.round(normalizedValue)}%`}
      >
        {/* Background circle */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          fill="none"
          className="text-muted/20"
        />
        
        {/* Progress circle */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={strokeDasharray}
          strokeDashoffset={strokeDashoffset}
          className={cn("transition-all duration-500 ease-in-out", strokeColor)}
          style={{
            transformOrigin: `${center}px ${center}px`,
          }}
        />
      </svg>
      
      {/* Center content */}
      <div className="absolute inset-0 flex items-center justify-center">
        {children ? (
          children
        ) : showPercentage ? (
          <span
            className={cn(
              "font-semibold transition-colors duration-300",
              config.fontSize,
              colorScheme === 'traffic-light' ? textColor : 'text-foreground'
            )}
            data-testid="circular-progress-percentage"
          >
            {Math.round(normalizedValue)}%
          </span>
        ) : null}
      </div>
    </div>
  );
}

// Export utility functions for external use
export { getTrafficLightColor, getTrafficLightBgColor, getGradientColor };