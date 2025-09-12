import React from "react";
import { InfiniteMovingCards } from "@/components/ui/infinite-moving-cards";
import { type VisualHeadline } from './VisualHeadlineCard';

interface BellagalaInfiniteCardsProps {
  headlines: VisualHeadline[];
}

export default function BellagalaInfiniteCards({ headlines }: BellagalaInfiniteCardsProps) {
  // Transform headlines into the format expected by InfiniteMovingCards
  const transformedItems = headlines.map(headline => ({
    quote: headline.content.replace(/<[^>]*>/g, '').substring(0, 200) + (headline.content.length > 200 ? '...' : ''),
    name: headline.title,
    title: `${headline.department.charAt(0).toUpperCase() + headline.department.slice(1)} • ${headline.subtitle || 'Featured Work'}`
  }));

  return (
    <div className="h-[25rem] rounded-md flex flex-col antialiased bg-gradient-to-r from-purple-50 via-white to-sky-50 dark:bg-black dark:bg-grid-white/[0.05] items-center justify-center relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-r from-purple-100/20 via-transparent to-sky-100/20"></div>
      <div className="relative z-10">
        <h2 className="text-2xl font-bold text-center text-gray-800 dark:text-white mb-8">
          Latest Photography & Videography Highlights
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