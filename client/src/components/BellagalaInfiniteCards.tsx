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
    <div className="h-[25rem] rounded-md flex flex-col antialiased bg-gradient-to-r from-purple-50 via-white to-sky-50 dark:bg-black dark:bg-grid-white/[0.05] items-center justify-center relative overflow-hidden mb-8">
      <div className="absolute inset-0 bg-gradient-to-r from-purple-100/20 via-transparent to-sky-100/20"></div>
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