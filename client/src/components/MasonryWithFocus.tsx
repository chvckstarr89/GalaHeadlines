import React, { useState, createContext, useContext } from 'react';
import TrueMasonryGrid, { MasonryItem } from './TrueMasonryGrid';

// Context to pass grid configuration to masonry items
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

  return (
    <FocusContext.Provider value={{ hoveredCard: null, setHoveredCard: () => {}, gap, rowUnit }}>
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
  const { gap, rowUnit } = useContext(FocusContext);


  return (
    <MasonryItem 
      columnSpan={columnSpan} 
      onResize={onResize}
      gap={gap}
      rowUnit={rowUnit}
    >
      {children}
    </MasonryItem>
  );
}