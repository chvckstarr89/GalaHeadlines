import { useState } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Heart, MessageSquare, ExternalLink, Sparkles, Star, Camera } from 'lucide-react';
import { sizeToColClass, sizeToMinHeight, getEnhancedCardLayout, type CardSize, type CardType } from '@/lib/layout';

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

export interface Headline {
  id: string;
  title: string;
  subtitle?: string;
  content: string;
  department: 'photography' | 'videography' | 'wow-factors' | 'sales' | 'marketing' | 'operations' | 'hr' | 'company';
  contentType: 'text' | 'image' | 'video';
  mediaUrl?: string;
  images?: Array<{ url: string; alt: string; caption?: string }>;
  featured?: boolean;
  likes: number;
  isLiked: boolean;
  commentCount: number;
  createdAt: Date;
  ctaText?: string;
  ctaUrl?: string;
  cardSize?: CardSize;
  cardType?: CardType;
}

interface HeadlineCardProps {
  headline: Headline;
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

const isNew = (date: Date) => {
  const now = new Date();
  const diffHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);
  return diffHours < 24;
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

  const handleDoubleTap = () => {
    const now = Date.now();
    if (now - lastTap < 300) {
      onLike?.(headline.id);
    }
    setLastTap(now);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      whileHover={{ 
        y: -12, 
        scale: 1.02,
        transition: { 
          duration: 0.4, 
          ease: [0.25, 0.46, 0.45, 0.94] // Custom cubic-bezier for elegant easing
        } 
      }}
      className={`cursor-pointer ${columnSpanClass}`}
      onClick={() => onClick?.(headline.id)}
      onTouchEnd={handleDoubleTap}
    >
      <Card className={`${config.bg} ${config.text} ${minHeightClass} border border-card-border shadow-md hover:shadow-lg transition-all duration-300 overflow-hidden`}>
        {/* Media Content */}
        {headline.mediaUrl && headline.contentType === 'image' && (
          <ImageWithFallback 
            src={headline.mediaUrl} 
            alt={headline.title}
            className="aspect-video overflow-hidden"
          />
        )}

        {headline.images && headline.images.length > 0 && (
          <ImageWithFallback 
            src={headline.images[0].url} 
            alt={headline.images[0].alt}
            className="aspect-video overflow-hidden"
          />
        )}

        <CardContent className="p-6">
          {/* Header */}
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge className={config.badge}>
                {headline.department.replace('-', ' ').toUpperCase()}
              </Badge>
              {headline.featured && (
                <Badge className="bg-brand-accent/10 text-brand-accent border-brand-accent/20 font-secondary">
                  <Sparkles className="w-3 h-3 mr-1" />
                  WOW FACTOR
                </Badge>
              )}
              {enhancedLayout.isSpecialFeatured && (
                <Badge className="bg-gradient-to-r from-brand-coral to-brand-pink text-white border-0 font-secondary font-bold">
                  {cardType === 'gallery-of-the-week' ? '📸 GALLERY OF THE WEEK' : '🎬 VIDEO OF THE WEEK'}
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
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  onLike?.(headline.id);
                }}
                className={`p-2 hover:bg-white/10 ${headline.isLiked ? 'text-red-500' : ''}`}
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
              >
                <MessageSquare className="w-4 h-4 mr-1" />
                {headline.commentCount}
              </Button>
            </div>

            <div className="text-xs opacity-60">
              {headline.createdAt.toLocaleDateString()}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}