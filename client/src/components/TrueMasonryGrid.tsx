import { useEffect, useRef, useState, useCallback } from 'react';
import { motion } from 'framer-motion';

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

  const measureAndSetRowSpan = useCallback(() => {
    if (!ref.current) return;
    
    const height = ref.current.getBoundingClientRect().height;
    const span = Math.ceil((height + gap) / rowUnit);
    setRowSpan(span);
  }, [rowUnit, gap]);

  useEffect(() => {
    if (!ref.current) return;

    // Initial measurement
    measureAndSetRowSpan();

    // Set up ResizeObserver
    resizeObserverRef.current = new ResizeObserver(() => {
      measureAndSetRowSpan();
    });

    resizeObserverRef.current.observe(ref.current);

    // Also measure on window resize
    const handleResize = () => measureAndSetRowSpan();
    window.addEventListener('resize', handleResize);

    return () => {
      if (resizeObserverRef.current) {
        resizeObserverRef.current.disconnect();
      }
      window.removeEventListener('resize', handleResize);
    };
  }, [measureAndSetRowSpan]);

  // Provide a way for parent to trigger remeasurement
  const remeasure = useCallback(() => {
    // Use RAF to ensure DOM has updated
    requestAnimationFrame(() => {
      measureAndSetRowSpan();
    });
  }, [measureAndSetRowSpan]);

  return { ref, rowSpan, remeasure };
}

export function MasonryItem({ children, columnSpan = 1, onResize }: MasonryItemProps) {
  const { ref, rowSpan, remeasure } = useMasonryItem(8, 16); // rowUnit=8px, reduced gap for Pinterest density
  
  // Generate consistent random transform values for each item
  const [scatterTransform] = useState(() => {
    // Small random horizontal offset (-8px to +8px)
    const translateX = (Math.random() - 0.5) * 16;
    // Small random vertical offset (-4px to +4px) 
    const translateY = (Math.random() - 0.5) * 8;
    // Very subtle rotation (-1.5° to +1.5°)
    const rotate = (Math.random() - 0.5) * 3;
    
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
        transform: scatterTransform,
      } as React.CSSProperties}
      className="masonry-item"
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-100px" }}
      transition={{ 
        duration: 0.6,
        ease: [0.22, 1, 0.36, 1] // Custom easing for smooth reveal
      }}
    >
      {childrenWithProps}
    </motion.div>
  );
}

export default function TrueMasonryGrid({ 
  children, 
  className = "", 
  gap = 20, 
  rowUnit = 8,
  minColumnWidth = 260 
}: TrueMasonryGridProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  return (
    <div
      ref={containerRef}
      className={`true-masonry-grid ${className}`}
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(auto-fill, minmax(${minColumnWidth}px, 1fr))`,
        gap: `${gap}px`,
        gridAutoRows: `${rowUnit}px`,
        gridAutoFlow: 'row dense', // This is key for true masonry packing
      }}
    >
      {children}
    </div>
  );
}