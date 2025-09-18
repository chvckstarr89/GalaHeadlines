import { useLayoutEffect, useState } from 'react';
import { motion, LayoutGroup } from 'framer-motion';

interface TrueMasonryGridProps {
  children: React.ReactNode;
  className?: string;
  gap?: number;
}

interface MasonryItemProps {
  children: React.ReactNode;
  columnSpan?: 1 | 2;
}

export function MasonryItem({ children, columnSpan = 1 }: MasonryItemProps) {
  const [isVisible, setIsVisible] = useState(false);
  
  // Set item as visible once mounted for smooth animation
  useLayoutEffect(() => {
    setIsVisible(true);
  }, []);

  return (
    <motion.div
      style={{
        gridColumn: columnSpan === 2 ? 'span 2' : 'span 1',
        alignSelf: 'start', // Ensure card aligns to top of its grid area
      }}
      className="masonry-item"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ 
        opacity: isVisible ? 1 : 0, 
        scale: isVisible ? 1 : 0.95 
      }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ 
        duration: 0.4, 
        ease: [0.25, 0.46, 0.45, 0.94],
        delay: 0.02
      }}
    >
      {children}
    </motion.div>
  );
}

export default function TrueMasonryGrid({ 
  children, 
  className = "", 
  gap = 16
}: TrueMasonryGridProps) {
  return (
    <div
      className={`masonry-grid ${className}`}
      style={{
        display: 'grid',
        gap: `${gap}px`,
        width: '100%',
      }}
    >
      {/* Embedded styles for responsive behavior and fallback support */}
      <style dangerouslySetInnerHTML={{
        __html: `
          /* CSS Grid Masonry Layout */
          @supports (grid-template-rows: masonry) {
            .masonry-grid {
              grid-template-rows: masonry;
              grid-template-columns: repeat(1, 1fr);
            }
            
            /* Tablet: 2 columns from 768px to 1024px */
            @media (min-width: 768px) {
              .masonry-grid {
                grid-template-columns: repeat(2, 1fr);
              }
            }
            
            /* Desktop: 3 columns from 1025px to 1279px */
            @media (min-width: 1025px) {
              .masonry-grid {
                grid-template-columns: repeat(3, 1fr);
              }
            }
            
            /* Large Desktop: 4 columns from 1280px and up */
            @media (min-width: 1280px) {
              .masonry-grid {
                grid-template-columns: repeat(4, 1fr);
              }
            }
            
            .masonry-item {
              align-self: start;
            }
          }
          
          /* CSS Multicolumn Fallback - Pure CSS, no JavaScript */
          @supports not (grid-template-rows: masonry) {
            .masonry-grid {
              columns: 1;
              column-gap: ${gap}px;
              grid-template-rows: none;
              display: block;
            }
            
            /* Tablet: 2 columns from 768px to 1024px */
            @media (min-width: 768px) {
              .masonry-grid {
                columns: 2;
              }
            }
            
            /* Desktop: 3 columns from 1025px to 1279px */
            @media (min-width: 1025px) {
              .masonry-grid {
                columns: 3;
              }
            }
            
            /* Large Desktop: 4 columns from 1280px and up */
            @media (min-width: 1280px) {
              .masonry-grid {
                columns: 4;
              }
            }
            
            .masonry-item {
              break-inside: avoid;
              margin-bottom: ${gap}px;
              width: 100%;
              display: inline-block;
            }
          }
          
          /* Extra Large desktop: maintain 4 columns with max width */
          @media (min-width: 1440px) {
            .masonry-grid {
              max-width: 1400px;
              margin: 0 auto;
            }
          }
        `
      }} />
      
      <LayoutGroup>
        {children}
      </LayoutGroup>
    </div>
  );
}