import { useState } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Heart, MessageSquare, ExternalLink, Sparkles, Star, Camera } from 'lucide-react';
import VisitorCounter from '@/components/ui/visitor-counter';
import { sizeToColClass, sizeToMinHeight, getEnhancedCardLayout, type CardSize, type CardType } from '@/lib/layout';
import MediaCarousel from '@/components/MediaCarousel';
import type { HeadlineWithMedia } from '@shared/schema';

// Image component with camera icon fallback
function ImageWithFallback({ src, alt, className }: { src: string; alt: string; className: string }) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div className={`bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center ${className}`}>
        <Camera className="w-12 h-12 text-gray-400" data-testid="camera-placeholder" />
      </div>
    );
  }

  return (
    <div className={className}>
      <img 
        src={src} 
        alt={alt}
        className="w-full h-full object-cover"
        loading="lazy"
        onError={() => setHasError(true)}
      />
    </div>
  );
}

// Extended type for HeadlineCard with proper date handling and legacy support
export interface HeadlineCardData extends Omit<HeadlineWithMedia, 'createdAt' | 'updatedAt'> {
  createdAt: Date | string; // Support both Date objects and string dates from API
  contentType?: 'text' | 'image' | 'video'; // Legacy support
  mediaUrl?: string; // Legacy support
  cardSize?: CardSize;
  cardType?: CardType;
}

interface HeadlineCardProps {
  headline: HeadlineCardData;
  onLike?: (id: string) => void;
  onComment?: (id: string) => void;
  onClick?: (id: string) => void;
}

const departmentConfig = {
  'photography': {
    bg: 'bg-card hover:bg-card/80',
    text: 'text-card-foreground',
    badge: 'bg-dept-photography/10 text-dept-photography border-dept-photography/20 font-secondary',
    minHeight: 'min-h-[280px]'
  },
  'videography': {
    bg: 'bg-card hover:bg-card/80',
    text: 'text-card-foreground',
    badge: 'bg-dept-videography/10 text-dept-videography border-dept-videography/20 font-secondary',
    minHeight: 'min-h-[300px]'
  },
  'wow-factors': {
    bg: 'gradient-brand-wow',
    text: 'text-white',
    badge: 'bg-white/20 text-white border-white/30 font-secondary',
    minHeight: 'min-h-[350px]'
  },
  'sales': {
    bg: 'bg-card hover:bg-card/80',
    text: 'text-card-foreground',
    badge: 'bg-dept-sales/10 text-dept-sales border-dept-sales/20 font-secondary',
    minHeight: 'min-h-[300px]'
  },
  'marketing': {
    bg: 'gradient-dept-marketing',
    text: 'text-card-foreground',
    badge: 'bg-dept-marketing/10 text-dept-marketing border-dept-marketing/20 font-secondary',
    minHeight: 'min-h-[250px]'
  },
  'operations': {
    bg: 'bg-card hover:bg-card/80',
    text: 'text-card-foreground', 
    badge: 'bg-dept-operations/10 text-dept-operations border-dept-operations/20 font-secondary',
    minHeight: 'min-h-[200px]'
  },
  'hr': {
    bg: 'gradient-dept-hr',
    text: 'text-card-foreground',
    badge: 'bg-dept-hr/10 text-dept-hr border-dept-hr/20 font-secondary',
    minHeight: 'min-h-[250px]'
  },
  'company': {
    bg: 'bg-card hover:bg-card/80',
    text: 'text-card-foreground',
    badge: 'bg-dept-company/10 text-dept-company border-dept-company/20 font-secondary',
    minHeight: 'min-h-[280px]'
  }
};

// Safe date parsing helper that handles both Date objects and strings
const parseDate = (date: Date | string): Date => {
  if (date instanceof Date) {
    return date;
  }
  const parsed = new Date(date);
  return isNaN(parsed.getTime()) ? new Date() : parsed;
};

const isNew = (date: Date | string) => {
  const now = new Date();
  const parsedDate = parseDate(date);
  const diffHours = (now.getTime() - parsedDate.getTime()) / (1000 * 60 * 60);
  return diffHours < 24;
};

const formatDate = (date: Date | string): string => {
  return parseDate(date).toLocaleDateString();
};

export default function HeadlineCard({ headline, onLike, onComment, onClick }: HeadlineCardProps) {
  const [lastTap, setLastTap] = useState(0);
  const config = departmentConfig[headline.department];
  
  // Get enhanced card layout based on both cardSize and cardType
  const cardSize: CardSize = headline.cardSize || 'medium';
  const cardType: CardType = headline.cardType || 'regular';
  const enhancedLayout = getEnhancedCardLayout(cardSize, cardType);
  
  // Use enhanced layout for special featured cards
  const columnSpanClass = enhancedLayout.columnSpanClass;
  const minHeightClass = enhancedLayout.minHeightClass;

  // Check if this card has a gallery carousel that would conflict with double-tap
  const hasGalleryCarousel = cardType === 'gallery-of-the-week' && headline.media && headline.media.length > 1;

  const handleDoubleTap = () => {
    // Disable double-tap like when card has gallery carousel to prevent conflict with swipe gestures
    if (hasGalleryCarousel) return;
    
    const now = Date.now();
    if (now - lastTap < 300) {
      onLike?.(headline.id);
    }
    setLastTap(now);
  };

  // Special layout for Video of the Week - 16:9 aspect ratio
  if (cardType === 'video-of-the-week') {
    const videoMedia = headline.media && headline.media.length > 0 ? headline.media[0] : null;
    
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        whileHover={{ scale: 1.02, transition: { duration: 0.2 } }}
        className={`cursor-pointer ${columnSpanClass}`}
        onClick={() => onClick?.(headline.id)}
        onTouchEnd={handleDoubleTap}
        data-testid={`card-video-week-${headline.id}`}
      >
        <Card className={`${minHeightClass} border border-card-border shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden relative`}>
          {/* Video Container - Always 16:9 aspect ratio */}
          <div className="aspect-[16/9] relative overflow-hidden">
            {videoMedia && videoMedia.type === 'video' && (
              <div className="absolute inset-0">
                {/* Check if it's a Vimeo URL */}
                {videoMedia.url.includes('vimeo.com') ? (
                  <iframe
                    src={`https://player.vimeo.com/video/${videoMedia.url.split('/').pop()}?badge=0&autopause=0&player_id=0&app_id=58479`}
                    className="w-full h-full"
                    frameBorder="0"
                    allow="autoplay; fullscreen; picture-in-picture"
                    allowFullScreen
                    title={headline.title}
                  />
                ) : videoMedia.url.includes('youtube.com') || videoMedia.url.includes('youtu.be') ? (
                  <iframe
                    src={`https://www.youtube.com/embed/${videoMedia.url.includes('youtu.be') ? 
                      videoMedia.url.split('/').pop() : 
                      new URL(videoMedia.url).searchParams.get('v')}?rel=0&modestbranding=1`}
                    className="w-full h-full"
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    title={headline.title}
                  />
                ) : videoMedia.url.endsWith('.mp4') ? (
                  <video
                    className="w-full h-full object-cover"
                    controls
                    preload="metadata"
                  >
                    <source src={videoMedia.url} type="video/mp4" />
                    Your browser does not support the video tag.
                  </video>
                ) : (
                  // Fallback for unknown video formats
                  <div className="w-full h-full bg-gray-900 flex items-center justify-center">
                    <div className="text-center text-white">
                      <div className="text-4xl mb-2">🎬</div>
                      <p>Video content</p>
                    </div>
                  </div>
                )}
                
                {/* Overlaid Badges */}
                <div className="absolute top-3 left-3 flex gap-2 z-10">
                  <Badge 
                    className="bg-gradient-to-r from-red-500/30 to-pink-500/30 text-white border-white/30 backdrop-blur-md font-secondary font-bold"
                    data-testid="badge-video-week"
                  >
                    🎬 VIDEO OF THE WEEK
                  </Badge>
                </div>

                {/* Engagement Overlay - Bottom Right */}
                <div className="absolute bottom-3 right-3 flex items-center gap-2 z-10">
                  <VisitorCounter
                    views={headline.views || 0}
                    headlineId={headline.id}
                    variant="overlay"
                    size="sm"
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      onLike?.(headline.id);
                    }}
                    className={`p-2 bg-black/40 hover:bg-black/60 backdrop-blur-sm border border-white/20 ${headline.likes > 0 ? 'text-red-400' : 'text-white'}`}
                    data-testid={`button-like-${headline.id}`}
                  >
                    <Heart className={`w-4 h-4 ${headline.likes > 0 ? 'fill-current' : ''}`} />
                    <span className="ml-1 text-xs">{headline.likes}</span>
                  </Button>
                </div>

                {/* Title Overlay - Bottom Left */}
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4 z-10">
                  <h3 className="font-bold text-white text-lg leading-tight line-clamp-2">
                    {headline.title}
                  </h3>
                  {headline.subtitle && (
                    <h4 className="font-medium text-white/90 text-sm mt-1 line-clamp-1">
                      {headline.subtitle}
                    </h4>
                  )}
                </div>
              </div>
            )}
          </div>
        </Card>
      </motion.div>
    );
  }

  // Special full bleed layout for Gallery of the Week
  if (cardType === 'gallery-of-the-week') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        whileHover={{ scale: 1.02, transition: { duration: 0.2 } }}
        className={`cursor-pointer ${columnSpanClass}`}
        onClick={() => onClick?.(headline.id)}
        onTouchEnd={handleDoubleTap}
        data-testid={`card-gallery-week-${headline.id}`}
      >
        <Card className={`${minHeightClass} border border-card-border shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden relative`}>
          {/* Full Bleed Carousel */}
          {headline.media && headline.media.length > 0 && (
            <div className="absolute inset-0">
              <MediaCarousel 
                media={headline.media.map(asset => ({
                  id: asset.id,
                  type: asset.type,
                  url: asset.url,
                  thumbnail: asset.thumbnail,
                  alt: asset.alt,
                  caption: asset.caption,
                  aspectRatio: asset.aspectRatio
                }))}
                className=""
                autoPlay={true}
                showControls={true}
              />
              
              {/* Overlaid Badges */}
              <div className="absolute top-3 left-3 flex gap-2 z-10">
                <Badge 
                  className="bg-gradient-to-r from-purple-500/30 to-pink-500/30 text-white border-white/30 backdrop-blur-md font-secondary font-bold"
                  data-testid="badge-of-week-gallery"
                >
                  <Camera className="w-3 h-3 mr-1" />
                  GALLERY OF THE WEEK
                </Badge>
              </div>

              {/* Engagement Overlay - Bottom Right */}
              <div className="absolute bottom-3 right-3 flex items-center gap-2 z-10">
                <VisitorCounter
                  views={headline.views || 0}
                  headlineId={headline.id}
                  variant="overlay"
                  size="sm"
                />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    onLike?.(headline.id);
                  }}
                  className={`p-2 bg-black/40 hover:bg-black/60 backdrop-blur-sm border border-white/20 ${headline.likes > 0 ? 'text-red-400' : 'text-white'}`}
                  data-testid={`button-like-${headline.id}`}
                >
                  <Heart className={`w-4 h-4 ${headline.likes > 0 ? 'fill-current' : ''}`} />
                  <span className="ml-1 text-xs">{headline.likes}</span>
                </Button>
              </div>

              {/* Title Overlay - Bottom Left */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4 z-10">
                <h3 className="font-bold text-white text-lg leading-tight line-clamp-2">
                  {headline.title}
                </h3>
                {headline.subtitle && (
                  <h4 className="font-medium text-white/90 text-sm mt-1 line-clamp-1">
                    {headline.subtitle}
                  </h4>
                )}
              </div>
            </div>
          )}
        </Card>
      </motion.div>
    );
  }

  // Function to render media content based on available data
  const renderMediaContent = () => {
    // Force 16:9 aspect ratio for Video of the Week cards
    const aspectRatioClass = cardType === 'video-of-the-week' ? 'aspect-[16/9]' : 'aspect-video';
    
    // Priority order: headline.media array > legacy mediaUrl > fallback
    if (headline.media && headline.media.length > 0) {
      // Convert MediaAsset[] to MediaCarousel format
      const mediaItems = headline.media.map(asset => ({
        id: asset.id,
        type: asset.type,
        url: asset.url,
        thumbnail: asset.thumbnail,
        alt: asset.alt,
        caption: asset.caption,
        aspectRatio: asset.aspectRatio
      }));

      // For Gallery of the Week with multiple images, use full MediaCarousel
      if (cardType === 'gallery-of-the-week' && mediaItems.length > 1) {
        return (
          <div className={`${aspectRatioClass} overflow-hidden relative`}>
            <MediaCarousel 
              media={mediaItems}
              autoPlay={false} // Disable autoplay in card view for better UX
              showControls={true}
              className="rounded-t-lg"
            />
          </div>
        );
      }
      
      // For single image, non-gallery cards, or Video of the Week cards
      return (
        <ImageWithFallback 
          src={mediaItems[0].url}
          alt={mediaItems[0].alt}
          className={`${aspectRatioClass} overflow-hidden`}
        />
      );
    }
    
    // Legacy fallback to mediaUrl
    if (headline.mediaUrl && headline.contentType === 'image') {
      return (
        <ImageWithFallback 
          src={headline.mediaUrl} 
          alt={headline.title}
          className={`${aspectRatioClass} overflow-hidden`}
        />
      );
    }
    
    // No media content to display
    return null;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      whileHover={{ 
        scale: 1.02,
        transition: { 
          duration: 0.4, 
          ease: [0.25, 0.46, 0.45, 0.94] // Custom cubic-bezier for elegant easing
        } 
      }}
      className={`cursor-pointer ${columnSpanClass}`}
      onClick={() => onClick?.(headline.id)}
      onTouchEnd={hasGalleryCarousel ? undefined : handleDoubleTap}
    >
      <Card className={`${config.bg} ${config.text} ${minHeightClass} border border-card-border shadow-md hover:shadow-lg transition-all duration-300 overflow-hidden`}>
        {/* Media Content */}
        {renderMediaContent()}

        <CardContent className="p-6">
          {/* Header */}
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-2 flex-wrap">
              {/* Only show department badge for special featured cards */}
              {enhancedLayout.isSpecialFeatured && (
                <Badge className="bg-gradient-to-r from-brand-coral to-brand-pink text-white border-0 font-secondary font-bold">
                  {cardType === 'gallery-of-the-week' ? '📸 GALLERY OF THE WEEK' : '🎬 VIDEO OF THE WEEK'}
                </Badge>
              )}
              {headline.featured && (
                <Badge className="bg-brand-accent/10 text-brand-accent border-brand-accent/20 font-secondary">
                  <Sparkles className="w-3 h-3 mr-1" />
                  WOW FACTOR
                </Badge>
              )}
              {isNew(headline.createdAt) && (
                <Badge className="bg-destructive/10 text-destructive border-destructive/20 font-secondary">
                  NEW
                </Badge>
              )}
            </div>
          </div>

          {/* Content */}
          <div className="space-y-3">
            <h3 className="font-bold text-lg leading-tight line-clamp-2">
              {headline.title}
            </h3>
            
            {headline.subtitle && (
              <h4 className="font-medium text-base opacity-80 line-clamp-1">
                {headline.subtitle}
              </h4>
            )}

            <div 
              className="text-sm opacity-75 line-clamp-4"
              dangerouslySetInnerHTML={{ __html: headline.content }}
            />

            {headline.ctaText && headline.ctaUrl && (
              <Button 
                variant="outline" 
                size="sm" 
                className="mt-3 font-secondary"
                onClick={(e) => {
                  e.stopPropagation();
                  window.open(headline.ctaUrl, '_blank');
                }}
              >
                <ExternalLink className="w-4 h-4 mr-2" />
                {headline.ctaText}
              </Button>
            )}
          </div>

          {/* Engagement */}
          <div className="flex items-center justify-between mt-6 pt-4 border-t border-white/20">
            <div className="flex items-center gap-4">
              <VisitorCounter
                views={headline.views || 0}
                headlineId={headline.id}
                variant="default"
                size="sm"
              />
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  onLike?.(headline.id);
                }}
                className={`p-2 hover:bg-white/10 ${headline.isLiked ? 'text-red-500' : ''}`}
                data-testid={`button-like-${headline.id}`}
              >
                <Heart className={`w-4 h-4 mr-1 ${headline.isLiked ? 'fill-current' : ''}`} />
                {headline.likes}
              </Button>
              
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  onComment?.(headline.id);
                }}
                className="p-2 hover:bg-white/10"
                data-testid={`button-comment-${headline.id}`}
              >
                <MessageSquare className="w-4 h-4 mr-1" />
                {headline.commentCount}
              </Button>
            </div>

            <div className="text-xs opacity-60">
              {formatDate(headline.createdAt)}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}