import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Star, Quote } from 'lucide-react';
import { useState } from 'react';
import ReviewModal from './ReviewModal';
import type { Review } from '@shared/schema';

interface ReviewCardProps {
  review: Review;
}

// Helper function to truncate text
function truncateText(text: string, maxLength: number = 180): { text: string; isTruncated: boolean } {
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
}

export default function ReviewCard({ review }: ReviewCardProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { text: truncatedContent, isTruncated } = truncateText(review.content);

  const handleCardClick = () => {
    setIsModalOpen(true);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleCardClick();
    }
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        whileHover={{ 
          y: -6, 
          transition: { duration: 0.2 }
        }}
        onClick={handleCardClick}
        onKeyDown={handleKeyDown}
        role="button"
        tabIndex={0}
        aria-label={`Open full review from ${review.clientName}`}
        data-testid={`card-review-${review.id}`}
      >
      <Card className={`
        min-h-[400px] border-card-border shadow-md hover:shadow-lg transition-all duration-300 overflow-hidden cursor-pointer hover-elevate
        ${review.featured 
          ? 'bg-gradient-to-br from-brand-accent/30 to-brand-primary/20 border-brand-primary/30' 
          : 'bg-card hover:bg-card/80'
        }
      `}>
        <CardContent className="p-6 h-full flex flex-col">
          {/* Header */}
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge className="bg-brand-primary/20 text-brand-primary border-brand-primary/30">
                REVIEW
              </Badge>
              {review.featured && (
                <Badge className="bg-brand-secondary/20 text-brand-secondary border-brand-secondary/30">
                  <Star className="w-3 h-3 mr-1 fill-current" />
                  FEATURED
                </Badge>
              )}
              <Badge variant="outline" className="bg-muted text-muted-foreground">
                {review.eventType}
              </Badge>
            </div>
          </div>

          {/* Star Rating */}
          <div className="flex items-center gap-1 mb-4">
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                className={`w-5 h-5 ${
                  i < review.rating
                    ? 'text-brand-secondary fill-current'
                    : 'text-muted-foreground/40'
                }`}
              />
            ))}
          </div>

          {/* Quote */}
          <div className="flex-1 mb-6">
            <div className="relative">
              <Quote className="w-6 h-6 text-brand-primary/30 mb-3" />
              <blockquote className="text-card-foreground font-medium leading-relaxed italic">
                "{truncatedContent}"
              </blockquote>
              {isTruncated && (
                <div className="mt-3">
                  <span className="text-brand-primary text-sm font-medium hover:text-brand-secondary transition-colors duration-200">
                    Read more...
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Client & Artist Info */}
          <div className="space-y-3 border-t border-border/50 pt-4">
            <div className="text-right">
              <p className="font-semibold text-foreground">
                — {review.clientName}
              </p>
            </div>
            
            {review.artistName && (
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <span>Artist:</span>
                  <span className="font-medium text-foreground">{review.artistName}</span>
                </div>
                {review.artistDivision && (
                  <Badge variant="outline" className="text-xs">
                    {review.artistDivision}
                  </Badge>
                )}
              </div>
            )}

            {review.artistMarket && (
              <div className="text-xs text-muted-foreground">
                Market: {review.artistMarket}
              </div>
            )}

            <div className="text-xs text-muted-foreground">
              {new Date(review.createdAt).toLocaleDateString('en-US', { 
                month: 'long', 
                day: 'numeric', 
                year: 'numeric' 
              })}
            </div>
          </div>
        </CardContent>
      </Card>
      </motion.div>
      
      <ReviewModal 
        review={review}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </>
  );
}