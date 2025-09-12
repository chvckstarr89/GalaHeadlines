import { ReactNode } from 'react';
import Masonry from 'react-masonry-css';
import { motion } from 'framer-motion';

interface MasonryGridProps {
  children: ReactNode;
  className?: string;
}

const breakpointColumns = {
  default: 4, // Desktop
  1100: 3,    // Tablet
  700: 2,     // Mobile
  500: 1      // Phone
};

export default function MasonryGrid({ children, className = "" }: MasonryGridProps) {
  return (
    <Masonry
      breakpointCols={breakpointColumns}
      className={`masonry-grid ${className}`}
      columnClassName="masonry-grid-column"
    >
      {children}
    </Masonry>
  );
}

// CSS classes for masonry layout
export const masonryStyles = `
.masonry-grid {
  display: flex;
  margin-left: -20px;
  width: auto;
}

.masonry-grid-column {
  padding-left: 20px;
  background-clip: padding-box;
}

.masonry-grid-column > div {
  margin-bottom: 20px;
}
`;