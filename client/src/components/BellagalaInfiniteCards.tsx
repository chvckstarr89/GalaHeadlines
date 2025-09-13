import React from "react";
import { InfiniteMovingCards } from "@/components/ui/infinite-moving-cards";
import type { Review } from '@shared/schema';

interface BellagalaInfiniteCardsProps {
  reviews?: Review[];
}

export default function BellagalaInfiniteCards({ reviews }: BellagalaInfiniteCardsProps) {
  // Ensure reviews is always an array to prevent runtime errors
  const safeReviews = reviews || [];
  
  return (
    <div className="h-[25rem] flex flex-col antialiased items-center justify-center relative overflow-hidden mb-8">
      <InfiniteMovingCards
        reviews={safeReviews}
        direction="right"
        speed="slow"
        pauseOnHover={true}
      />
    </div>
  );
}