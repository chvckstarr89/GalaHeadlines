import { useState, createContext, useContext } from 'react';
import TrueMasonryGrid, { MasonryItem } from './TrueMasonryGrid';

// Context to manage focus state across all masonry items
interface FocusContextType {
  hoveredCard: string | null;
  setHoveredCard: (id: string | null) => void;
  gap?: number;
  rowUnit?: number;
}

const FocusContext = createContext<FocusContextType>({
  hoveredCard: null,
  setHoveredCard: () => {},
  gap: 12,
  rowUnit: 6,
});

interface MasonryWithFocusProps {
  children: React.ReactNode;
  className?: string;
  gap?: number;
  rowUnit?: number;
  minColumnWidth?: number;
}

export function MasonryWithFocus({ children, gap = 12, rowUnit = 6, ...props }: MasonryWithFocusProps) {
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);

  return (
    <FocusContext.Provider value={{ hoveredCard, setHoveredCard, gap, rowUnit }}>
      <TrueMasonryGrid gap={gap} rowUnit={rowUnit} {...props}>
        {children}
      </TrueMasonryGrid>
    </FocusContext.Provider>
  );
}

interface FocusableCardProps {
  cardId: string;
  children: React.ReactNode;
  columnSpan?: 1 | 2;
  onResize?: () => void;
}

export function FocusableCard({ cardId, children, columnSpan, onResize }: FocusableCardProps) {
  const { hoveredCard, setHoveredCard, gap, rowUnit } = useContext(FocusContext);
  
  const isHovered = hoveredCard === cardId;
  const isSiblingHovered = hoveredCard !== null && hoveredCard !== cardId;

  return (
    <MasonryItem 
      columnSpan={columnSpan} 
      onResize={onResize}
      gap={gap}
      rowUnit={rowUnit}
    >
      <div
        onMouseEnter={() => setHoveredCard(cardId)}
        onMouseLeave={() => setHoveredCard(null)}
        className={`transition-all duration-300 ease-out ${
          isSiblingHovered ? 'blur-sm scale-[0.98] opacity-75' : ''
        } ${
          isHovered ? 'scale-[1.02] z-10 relative' : ''
        }`}
      >
        {children}
      </div>
    </MasonryItem>
  );
}