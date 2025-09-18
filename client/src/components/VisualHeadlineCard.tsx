import { useState } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Heart, MessageCircle, ExternalLink, Sparkles, Play, Camera, Video } from 'lucide-react';
import VisitorCounter from '@/components/ui/visitor-counter';
import MediaCarousel, { type MediaItem } from './MediaCarousel';
import { sizeToColClass, sizeToMinHeight, type CardSize } from '@/lib/layout';

export interface VisualHeadline {
  id: string;
  title: string;
  subtitle?: string;
  content: string;
  department: 'photography' | 'videography' | 'wow-factors' | 'sales' | 'marketing' | 'operations' | 'hr' | 'company';
  media: MediaItem[];
  featured?: boolean;
  likes: number;
  isLiked: boolean;
  commentCount: number;
  createdAt: Date;
  ctaText?: string;
  ctaUrl?: string;
  cardSize?: 'small' | 'medium' | 'large' | 'extra-large';
  cardType?: 'regular' | 'gallery-of-the-week' | 'video-of-the-week' | 'cover-photo';
  visible: boolean;
}

interface VisualHeadlineCardProps {
  headline: VisualHeadline;
  onLike?: (id: string) => void;
  onComment?: (id: string) => void;
  onClick?: (id: string) => void;
}

const departmentConfig = {
  'photography': {
    bg: 'gradient-dept-photography',
    text: 'text-gray-900',
    badge: 'bg-dept-photography/10 text-dept-photography border-dept-photography/20 font-secondary',
    icon: Camera,
    minHeight: 'min-h-[400px]'
  },
  'videography': {
    bg: 'gradient-dept-videography',
    text: 'text-gray-900',
    badge: 'bg-dept-videography/10 text-dept-videography border-dept-videography/20 font-secondary',
    icon: Video,
    minHeight: 'min-h-[450px]'
  },
  'wow-factors': {
    bg: 'gradient-brand-wow',
    text: 'text-white',
    badge: 'bg-white/20 text-white border-white/30 font-secondary',
    icon: Sparkles,
    minHeight: 'min-h-[500px]'
  },
  'sales': {
    bg: 'bg-card hover:bg-card/80',
    text: 'text-card-foreground',
    badge: 'bg-dept-sales/10 text-dept-sales border-dept-sales/20 font-secondary',
    icon: null,
    minHeight: 'min-h-[300px]'
  },
  'marketing': {
    bg: 'gradient-dept-marketing',
    text: 'text-card-foreground',
    badge: 'bg-dept-marketing/10 text-dept-marketing border-dept-marketing/20 font-secondary',
    icon: null,
    minHeight: 'min-h-[250px]'
  },
  'operations': {
    bg: 'bg-card hover:bg-card/80',
    text: 'text-card-foreground',
    badge: 'bg-dept-operations/10 text-dept-operations border-dept-operations/20 font-secondary',
    icon: null,
    minHeight: 'min-h-[200px]'
  },
  'hr': {
    bg: 'gradient-dept-hr',
    text: 'text-card-foreground',
    badge: 'bg-dept-hr/10 text-dept-hr border-dept-hr/20 font-secondary',
    icon: null,
    minHeight: 'min-h-[250px]'
  },
  'company': {
    bg: 'bg-card hover:bg-card/80',
    text: 'text-card-foreground',
    badge: 'bg-dept-company/10 text-dept-company border-dept-company/20 font-secondary',
    icon: null,
    minHeight: 'min-h-[280px]'
  }
};


const isNew = (date: Date) => {
  const now = new Date();
  const diffHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);
  return diffHours < 24;
};

export default function VisualHeadlineCard({ headline, onLike, onComment, onClick }: VisualHeadlineCardProps) {
  const [lastTap, setLastTap] = useState(0);
  const config = departmentConfig[headline.department];
  const Icon = config.icon;
  
  // Get card size based on headline cardSize property, defaulting to 'medium'
  const cardSize: CardSize = headline.cardSize || 'medium';
  const columnSpanClass = sizeToColClass(cardSize);
  const cardHeight = sizeToMinHeight(cardSize);
  
  const hasVideo = headline.media.some(item => item.type === 'video');
  const hasImages = headline.media.some(item => item.type === 'image');

  const handleDoubleTap = () => {
    const now = Date.now();
    if (now - lastTap < 300) {
      onLike?.(headline.id);
    }
    setLastTap(now);
  };

  // Special full bleed layout for Gallery of the Week
  if (headline.cardType === 'gallery-of-the-week') {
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
        <Card className={`${cardHeight} border border-card-border shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden relative`}>
          {/* Full Bleed Carousel */}
          {headline.media && headline.media.length > 0 && (
            <div className="absolute inset-0">
              <MediaCarousel 
                media={headline.media}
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
              <div className="absolute bottom-3 right-3 flex items-center gap-2 z-30">
                <VisitorCounter
                  views={headline.media ? headline.media.length * 50 : 0}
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
                  className={`p-2 bg-black/40 hover:bg-black/60 backdrop-blur-sm border border-white/20 ${headline.isLiked ? 'text-red-400' : 'text-white'}`}
                  data-testid={`button-like-${headline.id}`}
                >
                  <Heart className={`w-4 h-4 ${headline.isLiked ? 'fill-current' : ''}`} />
                  <span className="ml-1 text-xs">{headline.likes}</span>
                </Button>
              </div>

              {/* Title Overlay - Bottom Left */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4 z-10">
                <h3 className="font-bold text-white text-lg leading-tight line-clamp-2">
                  {headline.title}
                </h3>
                {headline.subtitle && (
                  <p className="font-normal font-serif text-white/90 text-base mt-1">
                    {headline.subtitle}
                  </p>
                )}
              </div>
            </div>
          )}
        </Card>
      </motion.div>
    );
  }

  // Special layout for Cover Photo cards
  if (headline.cardType === 'cover-photo' && headline.media && headline.media.length > 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        whileHover={{ scale: 1.02, transition: { duration: 0.2 } }}
        className={`cursor-pointer ${columnSpanClass}`}
        onClick={() => onClick?.(headline.id)}
        onTouchEnd={handleDoubleTap}
        data-testid={`card-cover-photo-${headline.id}`}
      >
        <Card className={`${cardHeight} border border-card-border shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden`}>
          {/* Cover Photo */}
          <div className="relative h-48 overflow-hidden">
            {headline.media[0].type === 'image' ? (
              <img
                src={headline.media[0].url}
                alt={headline.media[0].alt}
                className="w-full h-full object-cover"
                loading="lazy"
              />
            ) : (
              <div className="relative w-full h-full">
                <video
                  src={headline.media[0].url}
                  className="w-full h-full object-cover"
                  poster={headline.media[0].thumbnail}
                  muted
                  playsInline
                />
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                  <div className="w-12 h-12 bg-white/90 rounded-full flex items-center justify-center">
                    <div className="w-0 h-0 border-l-4 border-l-gray-800 border-y-transparent border-y-2 border-r-0 ml-1"></div>
                  </div>
                </div>
              </div>
            )}
            

          </div>

          {/* Content below cover photo */}
          <CardContent className="p-6 bg-card">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-2 flex-wrap">
                {/* No department badge for cover photo cards */}
                {isNew(headline.createdAt) && (
                  <Badge className="bg-destructive/10 text-destructive border-destructive/20 font-secondary">
                    NEW
                  </Badge>
                )}
              </div>
            </div>

            {/* Content */}
            <div className="space-y-3 flex-1">
              <h3 className="font-bold text-xl leading-tight line-clamp-2">
                {headline.title}
              </h3>
              
              {headline.subtitle && (
                <p className="font-normal font-serif text-base opacity-90">
                  {headline.subtitle}
                </p>
              )}

              <div 
                className="text-sm opacity-80 line-clamp-3 flex-1"
                dangerouslySetInnerHTML={{ __html: headline.content }}
              />

              {headline.ctaText && headline.ctaUrl && (
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="mt-4 self-start font-secondary"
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

            {/* Engagement Footer - Subdued */}
            <div className="flex items-center justify-between mt-6 pt-4 border-t border-border">
              <div className="text-xs text-muted-foreground">
                {headline.createdAt.toLocaleDateString('en-US', { 
                  month: 'short', 
                  day: 'numeric' 
                })} • {headline.createdAt.toLocaleTimeString('en-US', { 
                  hour: 'numeric', 
                  minute: '2-digit',
                  hour12: true 
                })}
              </div>
              <div className="flex items-center gap-3">
                <VisitorCounter
                  views={headline.media ? headline.media.length * 50 : 0}
                  headlineId={headline.id}
                  variant="minimal"
                  size="sm"
                />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    onLike?.(headline.id);
                  }}
                  className={`h-8 px-2 text-xs border-0 ${
                    headline.isLiked 
                      ? 'text-red-500 hover:text-red-600' 
                      : 'text-gray-400 hover:text-red-500'
                  }`}
                  data-testid={`button-like-${headline.id}`}
                >
                  <Heart className={`w-3 h-3 mr-1.5 ${headline.isLiked ? 'fill-current' : ''}`} />
                  {headline.likes}
                </Button>
                
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    onComment?.(headline.id);
                  }}
                  className="h-8 px-2 text-xs text-gray-400 hover:text-blue-500 border-0"
                  data-testid={`button-comment-${headline.id}`}
                >
                  <MessageCircle className="w-3 h-3 mr-1.5" />
                  {headline.commentCount}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  // Regular card layout for all other card types
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      whileHover={{ scale: 1.02, transition: { duration: 0.2 } }}
      className={`cursor-pointer ${columnSpanClass}`}
      onClick={() => onClick?.(headline.id)}
      onTouchEnd={handleDoubleTap}
    >
      <Card className={`${config.bg} ${config.text} ${cardHeight} border border-card-border shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden`}>
        {/* Media Gallery */}
        {headline.media && headline.media.length > 0 && (
          <div className="relative">
            <MediaCarousel 
              media={headline.media}
              className="rounded-t-lg"
              autoPlay={!hasVideo}
              showControls={true}
            />
            
            {/* Media Type Indicator */}
            <div className="absolute top-3 left-3 flex gap-2">
              {hasImages && (
                <Badge className="bg-black/40 text-white border-white/20 backdrop-blur-sm">
                  <Camera className="w-3 h-3 mr-1" />
                  {headline.media.filter(m => m.type === 'image').length}
                </Badge>
              )}
              {hasVideo && (
                <Badge className="bg-black/40 text-white border-white/20 backdrop-blur-sm">
                  <Play className="w-3 h-3 mr-1" />
                  {headline.media.filter(m => m.type === 'video').length}
                </Badge>
              )}
            </div>
          </div>
        )}

        <CardContent className="p-6 flex flex-col flex-1">
          {/* Header */}
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-2 flex-wrap">
              {/* Special "Of the Week" badges */}
              {headline.cardType === 'video-of-the-week' && (
                <Badge 
                  className="bg-gradient-to-r from-blue-500/20 to-cyan-500/20 text-blue-700 border-blue-300 font-secondary font-bold"
                  data-testid="badge-of-week-video"
                >
                  <Video className="w-3 h-3 mr-1" />
                  VIDEO OF THE WEEK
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
          <div className="space-y-3 flex-1">
            <h3 className="font-bold text-xl leading-tight line-clamp-2">
              {headline.title}
            </h3>
            
            {headline.subtitle && (
              <p className="font-normal font-serif text-base opacity-90">
                {headline.subtitle}
              </p>
            )}

            <div 
              className="text-sm opacity-80 line-clamp-3 flex-1"
              dangerouslySetInnerHTML={{ __html: headline.content }}
            />

            {headline.ctaText && headline.ctaUrl && (
              <Button 
                variant="outline" 
                size="sm" 
                className="mt-4 self-start font-secondary"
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

          {/* Engagement Footer - Subdued */}
          <div className="flex items-center justify-between mt-6 pt-4 border-t border-white/20">
            <div className="text-xs opacity-70">
              {headline.createdAt.toLocaleDateString('en-US', { 
                month: 'short', 
                day: 'numeric' 
              })} • {headline.createdAt.toLocaleTimeString('en-US', { 
                hour: 'numeric', 
                minute: '2-digit',
                hour12: true 
              })}
            </div>
            <div className="flex items-center gap-3">
              <VisitorCounter
                views={headline.media ? headline.media.length * 50 : 0}
                headlineId={headline.id}
                variant="minimal"
                size="sm"
              />
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  onLike?.(headline.id);
                }}
                className={`h-8 px-2 text-xs border-0 ${
                  headline.isLiked 
                    ? 'text-red-500 hover:text-red-600' 
                    : 'text-gray-400 hover:text-red-500'
                }`}
                data-testid={`button-like-${headline.id}`}
              >
                <Heart className={`w-3 h-3 mr-1.5 ${headline.isLiked ? 'fill-current' : ''}`} />
                {headline.likes}
              </Button>
              
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  onComment?.(headline.id);
                }}
                className="h-8 px-2 text-xs text-gray-400 hover:text-blue-500 border-0"
                data-testid={`button-comment-${headline.id}`}
              >
                <MessageCircle className="w-3 h-3 mr-1.5" />
                {headline.commentCount}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}