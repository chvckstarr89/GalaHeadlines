import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Heart, MessageCircle, Share2, Calendar, User, ChevronLeft, ChevronRight } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { AspectRatio } from '@/components/ui/aspect-ratio';
import type { VisualHeadline } from './VisualHeadlineCard';
import { useHeadlineComments } from '@/hooks/useData';
import CommentDialog from './CommentDialog';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

interface HeadlineDetailModalProps {
  headline: VisualHeadline | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onLike: (id: string) => void;
  onComment: (id: string) => void;
  onShare?: (headline: VisualHeadline) => void;
}

export default function HeadlineDetailModal({
  headline,
  open,
  onOpenChange,
  onLike,
  onComment,
  onShare
}: HeadlineDetailModalProps) {
  const [currentMediaIndex, setCurrentMediaIndex] = useState(0);
  const [showComments, setShowComments] = useState(false);
  const [commentDialogOpen, setCommentDialogOpen] = useState(false);
  
  // Fetch comments when headline changes - use empty string as fallback
  const { data: comments = [], isLoading: commentsLoading } = useHeadlineComments(
    headline?.id || ''
  );

  // ALL useCallback hooks moved BEFORE conditional return
  const handlePrevMedia = useCallback(() => {
    if (headline?.media && currentMediaIndex > 0) {
      setCurrentMediaIndex(currentMediaIndex - 1);
    }
  }, [headline?.media, currentMediaIndex]);

  const handleNextMedia = useCallback(() => {
    if (headline?.media && currentMediaIndex < headline.media.length - 1) {
      setCurrentMediaIndex(currentMediaIndex + 1);
    }
  }, [headline?.media, currentMediaIndex]);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') handlePrevMedia();
    if (e.key === 'ArrowRight') handleNextMedia();
    if (e.key === 'Escape') onOpenChange(false);
  }, [handlePrevMedia, handleNextMedia, onOpenChange]);

  // ALL useEffect hooks moved BEFORE conditional return
  useEffect(() => {
    if (headline) {
      setCurrentMediaIndex(0);
      setShowComments(false);
    }
  }, [headline?.id]);

  useEffect(() => {
    if (!open) return;
    
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, handleKeyDown]);

  // Early return AFTER ALL hooks are called
  if (!headline) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-5xl h-[90vh] p-0">
          <DialogHeader className="sr-only">
            <DialogTitle>Headline Details</DialogTitle>
          </DialogHeader>
          <div className="flex items-center justify-center h-full">
            <p className="text-muted-foreground">No headline selected</p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  const hasMultipleMedia = headline.media && headline.media.length > 1;
  const currentMedia = headline.media?.[currentMediaIndex];

  const departmentConfig: Record<string, { color: string; bgColor: string }> = {
    photography: { color: 'text-brand-primary', bgColor: 'bg-brand-primary/10' },
    videography: { color: 'text-brand-secondary', bgColor: 'bg-brand-secondary/10' },
    'wow-factors': { color: 'text-brand-accent', bgColor: 'bg-brand-accent/10' },
    sales: { color: 'text-dept-sales', bgColor: 'bg-dept-sales/10' },
    marketing: { color: 'text-dept-marketing', bgColor: 'bg-dept-marketing/10' },
    operations: { color: 'text-dept-operations', bgColor: 'bg-dept-operations/10' },
    hr: { color: 'text-dept-hr', bgColor: 'bg-dept-hr/10' },
    company: { color: 'text-dept-company', bgColor: 'bg-dept-company/10' }
  };

  const deptConfig = departmentConfig[headline.department] || departmentConfig.company;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent 
          className="max-w-5xl h-[90vh] p-0 overflow-hidden"
          data-testid="dialog-headline-detail"
        >
        <DialogHeader className="sr-only">
          <DialogTitle>{headline.title}</DialogTitle>
        </DialogHeader>
        <div className="flex h-full">
          {/* Media Section */}
          <div className="flex-1 bg-black relative flex items-center justify-center">
            {currentMedia && (
              <>
                {currentMedia.type === 'video' ? (
                  <div className="w-full h-full flex items-center justify-center">
                    {currentMedia.url.includes('vimeo') ? (
                      <iframe
                        src={currentMedia.url}
                        className="w-full h-full"
                        frameBorder="0"
                        allow="autoplay; fullscreen; picture-in-picture"
                        allowFullScreen
                      />
                    ) : (
                      <video
                        src={currentMedia.url}
                        className="max-w-full max-h-full"
                        controls
                        autoPlay
                      />
                    )}
                  </div>
                ) : (
                  <img
                    src={currentMedia.url}
                    alt={currentMedia.alt}
                    className="max-w-full max-h-full object-contain"
                  />
                )}

                {/* Media Navigation */}
                {hasMultipleMedia && (
                  <>
                    <button
                      onClick={handlePrevMedia}
                      disabled={currentMediaIndex === 0}
                      className={cn(
                        "absolute left-4 top-1/2 -translate-y-1/2 p-2 rounded-full",
                        "bg-black/50 text-white hover:bg-black/70 transition-colors",
                        "disabled:opacity-30 disabled:cursor-not-allowed"
                      )}
                      data-testid="button-prev-media"
                    >
                      <ChevronLeft className="w-6 h-6" />
                    </button>
                    <button
                      onClick={handleNextMedia}
                      disabled={currentMediaIndex === headline.media.length - 1}
                      className={cn(
                        "absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-full",
                        "bg-black/50 text-white hover:bg-black/70 transition-colors",
                        "disabled:opacity-30 disabled:cursor-not-allowed"
                      )}
                      data-testid="button-next-media"
                    >
                      <ChevronRight className="w-6 h-6" />
                    </button>

                    {/* Media Indicators */}
                    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                      {headline.media.map((_, index) => (
                        <button
                          key={index}
                          onClick={() => setCurrentMediaIndex(index)}
                          className={cn(
                            "w-2 h-2 rounded-full transition-all",
                            index === currentMediaIndex
                              ? "bg-white w-8"
                              : "bg-white/50 hover:bg-white/70"
                          )}
                          data-testid={`button-media-indicator-${index}`}
                        />
                      ))}
                    </div>
                  </>
                )}

                {/* Caption */}
                {currentMedia.caption && (
                  <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/70 to-transparent">
                    <p className="text-white text-sm">{currentMedia.caption}</p>
                  </div>
                )}
              </>
            )}

            {/* No media placeholder */}
            {(!headline.media || headline.media.length === 0) && (
              <div className="w-full h-full flex items-center justify-center bg-muted">
                <p className="text-muted-foreground">No media available</p>
              </div>
            )}

            {/* Close button */}
            <button
              onClick={() => onOpenChange(false)}
              className="absolute top-4 right-4 p-2 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors"
              data-testid="button-close-modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content Section */}
          <div className="w-[400px] bg-background border-l flex flex-col">
            <ScrollArea className="flex-1">
              <div className="p-6 space-y-4">
                {/* Header */}
                <div className="space-y-2">
                  <Badge 
                    variant="secondary" 
                    className={cn(deptConfig.bgColor, deptConfig.color, "font-medium")}
                  >
                    {headline.department ? headline.department.charAt(0).toUpperCase() + headline.department.slice(1) : 'Department'}
                  </Badge>
                  
                  <h2 className="text-2xl font-bold">{headline.title}</h2>
                  
                  {headline.subtitle && (
                    <p className="text-muted-foreground">{headline.subtitle}</p>
                  )}

                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      <span>{headline.createdAt ? format(new Date(headline.createdAt), 'MMM d, yyyy') : 'No date'}</span>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Content */}
                <div className="prose prose-sm max-w-none text-foreground">
                  <div 
                    dangerouslySetInnerHTML={{ __html: headline.content }}
                  />
                </div>

                {/* CTA Button */}
                {headline.ctaText && headline.ctaUrl && (
                  <>
                    <Separator />
                    <Button 
                      className="w-full" 
                      onClick={() => window.open(headline.ctaUrl, '_blank')}
                      data-testid="button-cta"
                    >
                      {headline.ctaText}
                    </Button>
                  </>
                )}

                {/* Comments Section */}
                {showComments && (
                  <>
                    <Separator />
                    <div className="space-y-3">
                      <h3 className="font-semibold">Comments</h3>
                      {commentsLoading ? (
                        <p className="text-sm text-muted-foreground">Loading comments...</p>
                      ) : comments.length > 0 ? (
                        <div className="space-y-3">
                          {comments.map((comment: any) => (
                            <Card key={comment.id} className="p-3">
                              <div className="flex items-start gap-2">
                                <User className="w-4 h-4 mt-0.5 text-muted-foreground" />
                                <div className="flex-1 space-y-1">
                                  <div className="flex items-center gap-2">
                                    <span className="font-medium text-sm">{comment.userName}</span>
                                    <span className="text-xs text-muted-foreground">
                                      {format(new Date(comment.createdAt), 'MMM d, h:mm a')}
                                    </span>
                                  </div>
                                  <p className="text-sm">{comment.content}</p>
                                </div>
                              </div>
                            </Card>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">No comments yet</p>
                      )}
                    </div>
                  </>
                )}
              </div>
            </ScrollArea>

            {/* Actions Footer */}
            <div className="border-t p-4 bg-background">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onLike(headline.id)}
                    className={cn(
                      "gap-2",
                      headline.isLiked && "text-red-500"
                    )}
                    data-testid="button-like"
                  >
                    <Heart className={cn("w-4 h-4", headline.isLiked && "fill-current")} />
                    <span>{headline.likes}</span>
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setShowComments(!showComments);
                      if (!showComments) {
                        onComment(headline.id);
                      }
                    }}
                    className="gap-2"
                    data-testid="button-comment"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>{headline.commentCount}</span>
                  </Button>

                  {onShare && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onShare(headline)}
                      data-testid="button-share"
                    >
                      <Share2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCommentDialogOpen(true)}
                  data-testid="button-add-comment"
                >
                  Add Comment
                </Button>
              </div>
            </div>
          </div>
          </div>
        </DialogContent>
      </Dialog>
      
      {/* Comment Dialog */}
      {headline && (
        <CommentDialog
          open={commentDialogOpen}
          onOpenChange={setCommentDialogOpen}
          headlineId={headline.id}
          headlineTitle={headline.title}
        />
      )}
    </>
  );
}