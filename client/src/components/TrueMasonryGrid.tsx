import { useEffect, useLayoutEffect, useRef, useState, useCallback } from 'react';
import { motion, LayoutGroup } from 'framer-motion';

interface TrueMasonryGridProps {
  children: React.ReactNode;
  className?: string;
  gap?: number;
  rowUnit?: number;
  minColumnWidth?: number;
}

interface MasonryItemProps {
  children: React.ReactNode;
  columnSpan?: 1 | 2;
  onResize?: () => void;
}

// Hook to measure element height and calculate row span
function useMasonryItem(rowUnit: number, gap: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [rowSpan, setRowSpan] = useState(1);
  const resizeObserverRef = useRef<ResizeObserver>();
  const imageListenersRef = useRef<Array<() => void>>([]);
  const debounceTimeoutRef = useRef<NodeJS.Timeout>();

  const measureAndSetRowSpan = useCallback(() => {
    if (!ref.current) return;
    
    // Get the actual content height, not including the grid span
    const element = ref.current;
    const originalGridRowEnd = element.style.gridRowEnd;
    
    // Temporarily reset grid row to measure natural height
    element.style.gridRowEnd = 'auto';
    const height = element.getBoundingClientRect().height;
    element.style.gridRowEnd = originalGridRowEnd;
    
    // Calculate span based on natural height - FIXED FORMULA
    // Standard CSS grid masonry technique: divide by (rowHeight + rowGap)
    const span = Math.ceil((height + gap) / (rowUnit + gap));
    const finalSpan = Math.max(1, Math.min(span, 100)); // Cap at 100 rows max
    
    // Only update if changed to prevent infinite loops
    if (finalSpan !== rowSpan) {
      setRowSpan(finalSpan);
    }
  }, [rowUnit, gap, rowSpan]);

  // Debounced version of measureAndSetRowSpan
  const debouncedMeasureAndSetRowSpan = useCallback(() => {
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }
    debounceTimeoutRef.current = setTimeout(() => {
      measureAndSetRowSpan();
    }, 50);
  }, [measureAndSetRowSpan]);

  // Use layoutEffect for initial measurement before first paint
  useLayoutEffect(() => {
    if (!ref.current) return;

    // Initial measurement
    measureAndSetRowSpan();

    // Set up ResizeObserver with debouncing for smoother performance
    resizeObserverRef.current = new ResizeObserver(() => {
      debouncedMeasureAndSetRowSpan();
    });

    resizeObserverRef.current.observe(ref.current);

    // Set up image load listeners for remeasurement
    const images = ref.current.querySelectorAll('img');
    const cleanupFunctions: Array<() => void> = [];
    
    images.forEach((img) => {
      const handleLoad = () => measureAndSetRowSpan();
      img.addEventListener('load', handleLoad);
      cleanupFunctions.push(() => img.removeEventListener('load', handleLoad));
    });
    
    imageListenersRef.current = cleanupFunctions;

    // Also measure on window resize with debouncing
    const handleResize = () => debouncedMeasureAndSetRowSpan();
    window.addEventListener('resize', handleResize);

    return () => {
      if (resizeObserverRef.current) {
        resizeObserverRef.current.disconnect();
      }
      window.removeEventListener('resize', handleResize);
      
      // Clean up debounce timeout
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
      
      // Clean up image listeners
      imageListenersRef.current.forEach(cleanup => cleanup());
    };
  }, [measureAndSetRowSpan, debouncedMeasureAndSetRowSpan]);

  // Provide a way for parent to trigger remeasurement
  const remeasure = useCallback(() => {
    // Use RAF to ensure DOM has updated
    requestAnimationFrame(() => {
      measureAndSetRowSpan();
    });
  }, [measureAndSetRowSpan]);

  return { ref, rowSpan, remeasure };
}

export function MasonryItem({ children, columnSpan = 1, onResize, rowUnit = 6, gap = 12 }: MasonryItemProps & { rowUnit?: number; gap?: number }) {
  const { ref, rowSpan, remeasure } = useMasonryItem(rowUnit, gap);
  
  // Generate consistent random transform values for each item
  const [scatterTransform] = useState(() => {
    // Smaller random horizontal offset (-4px to +4px) - reduced for tighter packing
    const translateX = (Math.random() - 0.5) * 8;
    // Smaller random vertical offset (-2px to +2px) - reduced to minimize gaps
    const translateY = (Math.random() - 0.5) * 4;
    // Very subtle rotation (-1° to +1°) - reduced to minimize spacing disruption
    const rotate = (Math.random() - 0.5) * 2;
    
    return `translate(${translateX}px, ${translateY}px) rotate(${rotate}deg)`;
  });
  
  
  useEffect(() => {
    if (onResize) {
      onResize();
    }
  }, [rowSpan, onResize]);

  // Expose remeasure function to children through context if needed
  const childrenWithProps = typeof children === 'function' 
    ? (children as any)(remeasure)
    : children;

  return (
    <motion.div
      ref={ref}
      style={{
        '--row-span': rowSpan,
        '--column-span': columnSpan,
        gridRowEnd: `span ${rowSpan}`,
        gridColumn: `span ${columnSpan}`,
        alignSelf: 'start', // Ensure card aligns to top of its grid area
        // transform: scatterTransform, // Temporarily disabled to fix layout issues
        
      } as React.CSSProperties}
      className="masonry-item"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ 
        duration: 0.6, 
        ease: [0.25, 0.46, 0.45, 0.94], // Elegant cubic-bezier easing
        delay: 0.05 // Subtle stagger for elegance
      }}
      layout="position"
    >
      {childrenWithProps}
    </motion.div>
  );
}

export default function TrueMasonryGrid({ 
  children, 
  className = "", 
  gap = 8, // Reduced gap for tighter Pinterest-style layout
  rowUnit = 4, // Much smaller row unit for tighter vertical spacing
  minColumnWidth = 280 // Base column width, will be responsive
}: TrueMasonryGridProps) {
  const containerRef = useRef<HTMLDivElement>(null);


  return (
    <div
      ref={containerRef}
      className={`true-masonry-grid responsive-masonry ${className}`}
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(auto-fill, minmax(${minColumnWidth}px, 1fr))`,
        gap: `${gap}px`,
        gridAutoRows: `${rowUnit}px`,
        gridAutoFlow: 'row dense', // Dense packing to fill gaps and create multi-row layout
        width: '100%', // Ensure full width
        overflow: 'visible', // Ensure no clipping of grid items
        
      }}
    >
      <LayoutGroup>
        {children}
      </LayoutGroup>
    </div>
  );
}