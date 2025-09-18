import React, { useState, createContext, useContext } from 'react';
import TrueMasonryGrid, { MasonryItem } from './TrueMasonryGrid';

// Context to pass grid configuration to masonry items
interface FocusContextType {
  hoveredCard: string | null;
  setHoveredCard: (id: string | null) => void;
  gap?: number;
}

const FocusContext = createContext<FocusContextType>({
  hoveredCard: null,
  setHoveredCard: () => {},
  gap: 12,
});

interface MasonryWithFocusProps {
  children: React.ReactNode;
  className?: string;
  gap?: number;
}

export function MasonryWithFocus({ children, gap = 16, ...props }: MasonryWithFocusProps) {

  return (
    <FocusContext.Provider value={{ hoveredCard: null, setHoveredCard: () => {}, gap }}>
      <TrueMasonryGrid gap={gap} {...props}>
        {children}
      </TrueMasonryGrid>
    </FocusContext.Provider>
  );
}

interface FocusableCardProps {
  cardId: string;
  children: React.ReactNode;
  columnSpan?: 1 | 2;
}

export function FocusableCard({ cardId, children, columnSpan }: FocusableCardProps) {
  const { gap } = useContext(FocusContext);

  return (
    <MasonryItem 
      columnSpan={columnSpan}
    >
      {children}
    </MasonryItem>
  );
}