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
      <Card className={`bg-white border border-gray-200 shadow-sm hover-elevate transition-all duration-200 overflow-hidden relative group ${cardSizeClass} flex flex-col w-full`}>
        <div className="flex-1 relative aspect-[16/9] bg-black">
          {showPlayer ? (
            // Full Vimeo Player
            <iframe
              src={`https://player.vimeo.com/video/${vimeoId}?badge=0&autopause=0&player_id=0&app_id=58479&title=0&byline=0&portrait=0`}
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
                    <Play className="w-3 h-3 mr-1" />
                    VIDEO OF THE WEEK
                  </Badge>
                </div>
              )}
              
              {/* Center Play Button - Positioned independently for perfect centering */}
              <div className="absolute inset-0 flex items-center justify-center z-20">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handlePlayClick}
                  className={`rounded-full bg-white/20 backdrop-blur-sm border border-white/30 hover:bg-white/30 hover:scale-110 transition-all ${
                    isFullScreen 
                      ? 'w-20 h-20 sm:w-24 sm:h-24 lg:w-28 lg:h-28' 
                      : 'w-16 h-16'
                  }`}
                  data-testid={`button-play-${headline.id}`}
                >
                  <Play className={`text-white ml-1 ${
                    isFullScreen 
                      ? 'w-10 h-10 sm:w-12 sm:h-12 lg:w-14 lg:h-14' 
                      : 'w-8 h-8'
                  }`} />
                </Button>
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