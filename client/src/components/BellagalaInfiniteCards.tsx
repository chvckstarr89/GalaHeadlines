import React from "react";
import { InfiniteMovingCards } from "@/components/ui/infinite-moving-cards";
import type { Review } from '@shared/schema';

interface BellagalaInfiniteCardsProps {
  reviews: Review[];
}

export default function BellagalaInfiniteCards({ reviews }: BellagalaInfiniteCardsProps) {
  // Transform reviews into the format expected by InfiniteMovingCards
  const transformedItems = reviews.map(review => ({
    quote: review.content,
    name: review.clientName,
    title: `${review.artistName} • ${review.artistDivision} • ${review.eventType}`,
    rating: review.rating,
    featured: review.featured ?? false
  }));

  return (
    <div className="h-[25rem] flex flex-col antialiased items-center justify-center relative overflow-hidden mb-8">
      <InfiniteMovingCards
        items={transformedItems}
        direction="right"
        speed="slow"
        pauseOnHover={true}
      />
    </div>
  );
}