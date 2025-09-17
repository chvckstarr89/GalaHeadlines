import { useState } from 'react';
import { Heart, Play, Camera, Video, Settings, TrendingUp, Megaphone, Users, Building2, Star } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { type VisualHeadline } from './VisualHeadlineCard';
import { sizeToColClass, sizeToMinHeight, type CardSize } from '@/lib/layout';

interface VideoHeadlineCardProps {
  headline: VisualHeadline;
  onLike: (id: string) => void;
  onClick: (headline: VisualHeadline) => void;
  isFullScreen?: boolean;
}

const departmentColors = {
  photography: '#f59e0b',
  videography: '#3b82f6', 
  'wow-factors': '#8b5cf6',
  sales: '#10b981',
  marketing: '#06b6d4',
  operations: '#6b7280',
  hr: '#ec4899',
  company: '#8b5cf6'
} as const;

const departmentIcons = {
  photography: Camera,
  videography: Video,
  'wow-factors': Star,
  sales: TrendingUp,
  marketing: Megaphone,
  operations: Settings,
  hr: Users,
  company: Building2
} as const;

// Extract Vimeo video ID from URL
function getVimeoId(url: string): string | null {
  const match = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  return match ? match[1] : null;
}


export default function VideoHeadlineCard({ headline, onLike, onClick, isFullScreen = false }: VideoHeadlineCardProps) {
  const [isLiked, setIsLiked] = useState(headline.isLiked);
  const [showPlayer, setShowPlayer] = useState(false);
  
  const departmentColor = departmentColors[headline.department as keyof typeof departmentColors] || departmentColors.sales;
  const DepartmentIcon = departmentIcons[headline.department as keyof typeof departmentIcons] || departmentIcons.sales;
  const videoMedia = headline.media?.find(m => m.type === 'video' && m.url.includes('vimeo'));
  const vimeoId = videoMedia ? getVimeoId(videoMedia.url) : null;
  
  // Get card size class and column span based on cardSize prop using centralized layout system
  const cardSize: CardSize = headline.cardSize || 'medium';
  const cardSizeClass = isFullScreen ? 'aspect-video min-h-[50vh] lg:min-h-[60vh]' : sizeToMinHeight(cardSize);
  const columnSpanClass = isFullScreen ? 'w-full' : sizeToColClass(cardSize);

  const handleLike = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsLiked(!isLiked);
    onLike(headline.id);
  };

  const handleCardClick = (e: React.MouseEvent) => {
    onClick(headline);
  };

  const handlePlayClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowPlayer(true);
  };

  if (!vimeoId) {
    return null; // Fallback to regular card if no Vimeo video
  }

  return (
    <div
      className={`cursor-pointer transition-opacity duration-300 ${!headline.visible ? 'opacity-30' : 'opacity-100'} ${columnSpanClass} max-w-[95vw] sm:max-w-none`}
      onClick={handleCardClick}
      data-testid={`card-video-${headline.id}`}
    >
      Analysis of the Current Video Card Issue
      From examining your code, I've identified the key components and the exact issue with your "Gallery of the Week" video card not showing in 16:9 format:

      Current Code Structure:
      BellagalaHeadlines.tsx: Conditionally renders VideoHeadlineCard for both 'gallery-of-the-week' and 'video-of-the-week' card types
      VideoHeadlineCard.tsx: The component that renders the video cards with sizing logic
      layout.ts: Contains the sizing utilities (sizeToMinHeight, sizeToColClass)
      The Problem:
      In VideoHeadlineCard.tsx (line 84), there's a conditional check that only applies aspect-[16/9] to 'video-of-the-week' cards:

      <div className={`flex-1 relative ${headline.cardType === 'video-of-the-week' ? 'aspect-[16/9]' : 'aspect-video'}`}>
      For 'gallery-of-the-week' cards, it falls back to aspect-video which might not be enforcing the proper 16:9 ratio or video filling behavior you want.

      Solutions to Achieve 16:9 Format with Proper Video Filling:
      Solution 1: Update the Condition (Simplest)
      In VideoHeadlineCard.tsx, change line 84 to include both card types:

      <div className={`flex-1 relative ${headline.cardType === 'video-of-the-week' || headline.cardType === 'gallery-of-the-week' ? 'aspect-[16/9]' : 'aspect-video'}`}>
      Solution 2: More Robust Approach
      Replace the entire video container div (starting around line 84) with:

      <div className="flex-1 relative aspect-[16/9] bg-black">
        {showPlayer ? (
          // Full Vimeo Player
          <iframe
            src={`https://player.vimeo.com/video/${vimeoId}?autoplay=1&title=0&byline=0&portrait=0`}
            className="w-full h-full absolute inset-0"
            frameBorder="0"
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
            title={headline.title}
          />
        ) : (
          // Video Thumbnail with Overlay
          <>
            {/* Vimeo Thumbnail Background */}
            <div
              className="absolute inset-0 bg-cover bg-center"
              style={{
                backgroundImage: `url(https://vumbnail.com/${vimeoId}.jpg)`
              }}
            />

            {/* Dark Overlay for Text Readability */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
            {/* Video of the Week Badge */}
            {headline.cardType === 'video-of-the-week' && (
              <div className="absolute top-3 left-3 z-30">
                <Badge 
                  className="bg-gradient-to-r from-red-500/30 to-pink-500/30 text-white border-white/30 backdrop-blur-md font-secondary font-bold"
                  data-testid="badge-of-week-video"
                >
            {/* Play Button - Positioned independently for perfect centering */}
            <button
              onClick={handlePlayClick}
              className="absolute inset-0 flex items-center justify-center group hover:scale-110 transition-transform duration-200"
              aria-label="Play video"
            >
              <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center border-2 border-white/30 group-hover:bg-white/30 transition-colors">
                <Play className="w-6 h-6 text-white ml-1" />
              </div>
              
              {/* Content Overlay */}
              <CardContent className="absolute inset-0 p-6 flex flex-col justify-between text-white z-10">

              {/* Top Section - Empty spacer to push content to bottom */}
              <div></div>
              
              {/* Bottom Section - Content & Engagement */}
              <div className="mb-8">
                <div className="mb-4">
                  <h3 className={`font-bold leading-tight mb-2 text-white ${
                    isFullScreen 
                      ? 'text-3xl sm:text-4xl lg:text-5xl xl:text-6xl' 
                      : 'text-2xl'
                  }`}>
                    {headline.title}
                  </h3>
                  
                  {headline.subtitle && (
                    <p className={`text-white/80 line-clamp-2 ${
                      isFullScreen 
                        ? 'text-base sm:text-lg lg:text-xl' 
                        : 'text-sm'
                    }`}>
                      {headline.subtitle}
                    </p>
                  )}
                </div>
              </div>
              
              {/* Like Button - Bottom Right */}
              <div className="absolute bottom-4 right-4">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleLike}
                  className={`h-8 px-2 text-xs border-0 bg-black/40 backdrop-blur-sm rounded-full ${
                    isLiked 
                      ? 'text-red-400 hover:text-red-300' 
                      : 'text-white/80 hover:text-red-400'
                  }`}
                  data-testid={`button-like-${headline.id}`}
                >
                  <Heart className={`w-3 h-3 mr-1.5 ${isLiked ? 'fill-current' : ''}`} />
                  {headline.likes}
                </Button>
              </div>
            </CardContent>
          </>
          )}
        </div>
      </Card>
    </div>
  );
}