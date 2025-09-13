"use client";

import { cn } from "@/lib/utils";
import React, { useEffect, useState } from "react";
import ReviewModal from "../ReviewModal";
import type { Review } from '@shared/schema';

type ReviewStatus = 'positive' | 'neutral' | 'negative' | 'featured';

export const InfiniteMovingCards = ({
  reviews = [],
  direction = "left",
  speed = "fast",
  pauseOnHover = true,
  className,
}: {
  reviews?: Review[];
  direction?: "left" | "right";
  speed?: "fast" | "normal" | "slow";
  pauseOnHover?: boolean;
  className?: string;
}) => {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const scrollerRef = React.useRef<HTMLUListElement>(null);
  const [currentSpeed, setCurrentSpeed] = useState(speed);
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Helper function to truncate text
  const truncateText = (text: string, maxLength: number = 150): { text: string; isTruncated: boolean } => {
    if (text.length <= maxLength) {
      return { text, isTruncated: false };
    }
    
    // Find the last complete sentence within the limit
    const truncated = text.substring(0, maxLength);
    const lastPeriod = truncated.lastIndexOf('.');
    const lastExclamation = truncated.lastIndexOf('!');
    const lastQuestion = truncated.lastIndexOf('?');
    const lastSentenceEnd = Math.max(lastPeriod, lastExclamation, lastQuestion);
    
    if (lastSentenceEnd > maxLength * 0.6) {
      // If we found a sentence end and it's not too early, use it
      return {
        text: text.substring(0, lastSentenceEnd + 1),
        isTruncated: true
      };
    } else {
      // Otherwise, truncate at word boundary
      const lastSpace = truncated.lastIndexOf(' ');
      return {
        text: text.substring(0, lastSpace > 0 ? lastSpace : maxLength) + '...',
        isTruncated: true
      };
    }
  };

  const handleCardClick = (review: Review) => {
    setSelectedReview(review);
    setIsModalOpen(true);
  };

  const handleKeyDown = (event: React.KeyboardEvent, review: Review) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleCardClick(review);
    }
  };

  useEffect(() => {
    addAnimation();
  }, []);
  const [start, setStart] = useState(false);
  function addAnimation() {
    if (containerRef.current) {
      getDirection();
      getSpeed();
      setStart(true);
    }
  }
  const getDirection = () => {
    if (containerRef.current) {
      if (direction === "left") {
        containerRef.current.style.setProperty(
          "--animation-direction",
          "forwards",
        );
      } else {
        containerRef.current.style.setProperty(
          "--animation-direction",
          "reverse",
        );
      }
    }
  };
  const getSpeed = () => {
    if (containerRef.current) {
      if (currentSpeed === "fast") {
        containerRef.current.style.setProperty("--animation-duration", "35s"); // Slower than before
      } else if (currentSpeed === "normal") {
        containerRef.current.style.setProperty("--animation-duration", "50s");
      } else {
        containerRef.current.style.setProperty("--animation-duration", "90s");
      }
    }
  };

  // Smooth cursor-controlled speed with throttling
  const lastAnimationRef = React.useRef<number | null>(null);
  const handleMouseMove = React.useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    
    // Cancel previous animation frame to prevent stacking
    if (lastAnimationRef.current) {
      cancelAnimationFrame(lastAnimationRef.current);
    }
    
    // Use requestAnimationFrame for smooth updates
    lastAnimationRef.current = requestAnimationFrame(() => {
      if (!containerRef.current) return;
      
      const rect = containerRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const containerWidth = rect.width;
      const centerX = containerWidth / 2;
      const distanceFromCenter = Math.abs(x - centerX) / centerX;
      
      // Smoother easing curve for more elegant transitions
      const easedDistance = 1 - Math.pow(1 - distanceFromCenter, 2); // Ease-out curve
      const speedMultiplier = 0.4 + (easedDistance * 0.6); // Range: 0.4 to 1.0 (less extreme)
      const baseDuration = currentSpeed === "fast" ? 35 : currentSpeed === "normal" ? 50 : 90;
      const newDuration = baseDuration / speedMultiplier;
      
      // Add smooth transition when speed changes
      containerRef.current.style.transition = "animation-duration 0.3s ease-out";
      containerRef.current.style.setProperty("--animation-duration", `${newDuration}s`);
    });
  }, [currentSpeed]);

  const handleMouseLeave = React.useCallback(() => {
    // Smooth transition back to original speed
    if (containerRef.current) {
      containerRef.current.style.transition = "animation-duration 0.5s ease-in-out";
      getSpeed();
    }
  }, [currentSpeed]);

  const getReviewStatus = (rating: number = 0, featured: boolean | null = false): ReviewStatus => {
    if (featured) return 'featured';
    if (rating >= 4) return 'positive';
    if (rating === 3) return 'neutral';
    return 'negative';
  };

  const getStatusStyles = (status: ReviewStatus) => {
    const baseStyles = "relative w-[280px] sm:w-[320px] md:w-[380px] lg:w-[420px] max-w-[90vw] shrink-0 rounded-2xl border px-4 sm:px-6 md:px-8 py-4 sm:py-6 transition-all duration-500 ease-out hover:scale-[1.02] hover:-translate-y-1";
    
    switch (status) {
      case 'positive':
        return `${baseStyles} bg-[hsl(var(--review-positive-bg))] border-[hsl(var(--review-positive-border))] shadow-lg hover:shadow-xl`;
      case 'neutral':
        return `${baseStyles} bg-[hsl(var(--review-neutral-bg))] border-[hsl(var(--review-neutral-border))] shadow-lg hover:shadow-xl`;
      case 'negative':
        return `${baseStyles} bg-[hsl(var(--review-negative-bg))] border-[hsl(var(--review-negative-border))] shadow-lg hover:shadow-xl`;
      case 'featured':
        return `${baseStyles} bg-[hsl(var(--review-featured-bg))] border-[hsl(var(--review-featured-border))] shadow-xl hover:shadow-2xl ring-2 ring-[hsl(var(--review-featured))]`;
      default:
        return `${baseStyles} bg-[linear-gradient(180deg,#fafafa,#f5f5f5)] border-zinc-200 dark:border-zinc-700 dark:bg-[linear-gradient(180deg,#27272a,#18181b)]`;
    }
  };

  const getTextStyles = (status: ReviewStatus) => {
    switch (status) {
      case 'positive':
        return 'text-[hsl(var(--review-positive))] dark:text-[hsl(var(--review-positive))]';
      case 'neutral':
        return 'text-[hsl(var(--review-neutral))] dark:text-[hsl(var(--review-neutral))]';
      case 'negative':
        return 'text-[hsl(var(--review-negative))] dark:text-[hsl(var(--review-negative))]';
      case 'featured':
        return 'text-[hsl(var(--review-featured))] dark:text-[hsl(var(--review-featured))]';
      default:
        return 'text-neutral-800 dark:text-gray-100';
    }
  };
  return (
    <>
    <div
      ref={containerRef}
      className={cn(
        "scroller relative z-50 max-w-7xl overflow-hidden",
        className,
      )}
      style={{
        maskImage: "linear-gradient(to right, rgba(0,0,0,0) 0%, rgba(0,0,0,0.1) 5%, rgba(0,0,0,0.5) 15%, rgba(0,0,0,1) 25%, rgba(0,0,0,1) 75%, rgba(0,0,0,0.5) 85%, rgba(0,0,0,0.1) 95%, rgba(0,0,0,0) 100%)",
        WebkitMaskImage: "linear-gradient(to right, rgba(0,0,0,0) 0%, rgba(0,0,0,0.1) 5%, rgba(0,0,0,0.5) 15%, rgba(0,0,0,1) 25%, rgba(0,0,0,1) 75%, rgba(0,0,0,0.5) 85%, rgba(0,0,0,0.1) 95%, rgba(0,0,0,0) 100%)"
      }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <ul
        ref={scrollerRef}
        className={cn(
          "flex w-max min-w-full shrink-0 flex-nowrap gap-4 py-4",
          start && "animate-scroll",
          pauseOnHover && "hover:[animation-play-state:paused]",
        )}
      >
        {[...(reviews || []), ...(reviews || [])].map((review, idx) => {
          const status = getReviewStatus(review.rating, review.featured);
          const { text: truncatedContent, isTruncated } = truncateText(review.content);
          const displayTitle = `${review.artistName || 'Bellagala'} • ${review.artistDivision || 'Team'} • ${review.eventType}`;
          
          return (
            <li
              className={`${getStatusStyles(status)} cursor-pointer hover-elevate focus:outline-none focus:ring-2 focus:ring-brand-primary focus:ring-offset-2`}
              key={`review-${review.id}-${idx}`}
              data-testid={`carousel-review-card-${review.id}`}
              onClick={() => handleCardClick(review)}
              onKeyDown={(e) => handleKeyDown(e, review)}
              role="button"
              tabIndex={0}
              aria-label={`Open full review from ${review.clientName}`}
            >
              <blockquote>
                <div
                  aria-hidden="true"
                  className="user-select-none pointer-events-none absolute -top-0.5 -left-0.5 -z-1 h-[calc(100%_+_4px)] w-[calc(100%_+_4px)]"
                ></div>
                
                {/* Rating Stars - Visual indicator */}
                {review.rating && (
                  <div className="flex items-center mb-3">
                    {[...Array(5)].map((_, i) => (
                      <svg
                        key={i}
                        className={`w-4 h-4 ${
                          i < review.rating! ? getTextStyles(status) : 'text-gray-300'
                        }`}
                        fill="currentColor"
                        viewBox="0 0 20 20"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    ))}
                    {status === 'featured' && (
                      <span className={`ml-2 text-xs font-semibold px-2 py-1 rounded-full bg-[hsl(var(--review-featured))] text-white`}>
                        FEATURED
                      </span>
                    )}
                  </div>
                )}

                <div className={`relative z-50 text-sm leading-[1.6] font-medium ${getTextStyles(status)}`}>
                  "{truncatedContent}"
                  {isTruncated && (
                    <div className="mt-3">
                      <span className="text-brand-primary text-xs font-medium hover:text-brand-secondary transition-colors duration-200">
                        Read more...
                      </span>
                    </div>
                  )}
                </div>
                <div className="relative z-50 mt-6 flex flex-row items-center">
                  <span className="flex flex-col gap-1">
                    <span className="text-sm leading-[1.6] font-semibold text-neutral-700 dark:text-gray-300">
                      {review.clientName}
                    </span>
                    <span className="text-xs leading-[1.4] font-normal text-neutral-500 dark:text-gray-400">
                      {displayTitle}
                    </span>
                  </span>
                </div>
              </blockquote>
            </li>
          );
        })}
      </ul>
    </div>
    
    <ReviewModal 
      review={selectedReview}
      isOpen={isModalOpen}
      onClose={() => {
        setIsModalOpen(false);
        setSelectedReview(null);
      }}
    />
    </>
  );
};