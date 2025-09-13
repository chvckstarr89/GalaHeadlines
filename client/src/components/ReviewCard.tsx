import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Star, Quote } from 'lucide-react';

export interface Review {
  id: string;
  rating: number;
  content: string;
  clientName: string;
  artistName?: string;
  artistDivision?: string;
  artistMarket?: string;
  eventType: string;
  featured: boolean;
  createdAt: Date;
}

interface ReviewCardProps {
  review: Review;
}

export default function ReviewCard({ review }: ReviewCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      whileHover={{ y: -6, transition: { duration: 0.2 } }}
    >
      <Card className={`
        min-h-[400px] border-card-border shadow-md hover:shadow-lg transition-all duration-300 overflow-hidden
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
              <Quote className="w-6 h-6 text-brand-purple/30 mb-3" />
              <blockquote className="text-card-foreground font-medium leading-relaxed italic">
                "{review.content}"
              </blockquote>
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
              {review.createdAt.toLocaleDateString()}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}