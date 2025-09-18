import { motion, AnimatePresence } from 'framer-motion';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Star, Quote, Calendar, User, Building2, MapPin } from 'lucide-react';
import type { Review } from '@shared/schema';

interface ReviewModalProps {
  review: Review | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function ReviewModal({ review, isOpen, onClose }: ReviewModalProps) {
  if (!review) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
          <DialogContent 
            className="max-w-2xl max-h-[90vh] overflow-auto"
            data-testid="modal-review"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
            >
              <DialogHeader className="space-y-4">
                <DialogTitle className="flex items-center gap-3 text-xl">
                  <Quote className="w-6 h-6 text-brand-primary" />
                  Client Review
                </DialogTitle>
                <DialogDescription className="text-muted-foreground">
                  {review.rating} star review from {review.clientName} for {review.eventType}
                </DialogDescription>
                
                {/* Badges */}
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
              </DialogHeader>

              <div className="mt-6 space-y-6">
                {/* Star Rating */}
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-6 h-6 ${
                          i < review.rating
                            ? 'text-brand-secondary fill-current'
                            : 'text-muted-foreground/40'
                        }`}
                        data-testid={`star-${i + 1}`}
                      />
                    ))}
                  </div>
                  <span className="text-lg font-semibold text-foreground">
                    {review.rating} out of 5 stars
                  </span>
                </div>

                {/* Review Content */}
                <div className="bg-card/50 rounded-lg p-6 border border-border/50">
                  <Quote className="w-8 h-8 text-brand-primary/30 mb-4" />
                  <blockquote 
                    className="text-lg leading-relaxed text-card-foreground italic"
                    data-testid="text-review-content"
                  >
                    "<span dangerouslySetInnerHTML={{ __html: review.content }} />"
                  </blockquote>
                </div>

                {/* Client Information */}
                <div className="grid gap-4">
                  <div className="flex items-center gap-3 p-4 bg-accent/30 rounded-lg">
                    <User className="w-5 h-5 text-brand-primary" />
                    <div>
                      <p className="font-semibold text-foreground" data-testid="text-client-name">
                        {review.clientName}
                      </p>
                      <p className="text-sm text-muted-foreground">Client</p>
                    </div>
                  </div>

                  {/* Artist Information */}
                  {review.artistName && (
                    <div className="flex items-center gap-3 p-4 bg-accent/30 rounded-lg">
                      <Building2 className="w-5 h-5 text-brand-secondary" />
                      <div className="flex-1">
                        <p className="font-semibold text-foreground" data-testid="text-artist-name">
                          {review.artistName}
                        </p>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          {review.artistDivision && (
                            <Badge variant="outline" className="text-xs">
                              {review.artistDivision}
                            </Badge>
                          )}
                          {review.artistMarket && (
                            <div className="flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              <span>{review.artistMarket}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Event Details */}
                  <div className="flex items-center gap-3 p-4 bg-accent/30 rounded-lg">
                    <Calendar className="w-5 h-5 text-brand-primary" />
                    <div>
                      <p className="font-semibold text-foreground">
                        {review.eventType}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {review.eventDate 
                          ? new Date(review.eventDate).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric'
                            })
                          : 'Event Date Not Specified'
                        }
                      </p>
                    </div>
                  </div>
                </div>

                {/* Review Date */}
                <div className="pt-4 border-t border-border/50">
                  <p className="text-sm text-muted-foreground text-center">
                    Review submitted on {new Date(review.createdAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </p>
                </div>
              </div>
            </motion.div>
          </DialogContent>
        </Dialog>
      )}
    </AnimatePresence>
  );
}