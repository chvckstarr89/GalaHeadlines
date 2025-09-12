import React from "react";
import { InfiniteMovingCards } from "@/components/ui/infinite-moving-cards";
import { type Review } from './ReviewCard';

interface BellagalaInfiniteCardsProps {
  reviews: Review[];
}

export default function BellagalaInfiniteCards({ reviews }: BellagalaInfiniteCardsProps) {
  // Transform reviews into the format expected by InfiniteMovingCards
  const transformedItems = reviews.map(review => ({
    quote: review.content,
    name: review.clientName,
    title: `${review.artistName} • ${review.artistDivision} • ${review.eventType}`
  }));

  return (
    <div className="h-[25rem] rounded-md flex flex-col antialiased bg-white dark:bg-black items-center justify-center relative overflow-hidden mb-8">
      <div className="relative z-10">
        <h2 className="text-2xl font-bold text-center text-gray-800 dark:text-white mb-8">
          Client Reviews & Testimonials
        </h2>
        <InfiniteMovingCards
          items={transformedItems}
          direction="right"
          speed="slow"
          pauseOnHover={true}
        />
      </div>
    </div>
  );
}