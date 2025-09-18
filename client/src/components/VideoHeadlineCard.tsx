import { useState } from 'react';
import { Heart, Play, Camera, Video, Settings, TrendingUp, Megaphone, Users, Building2, Star } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { type VisualHeadline } from './VisualHeadlineCard';
import { sizeToColClass, sizeToMinHeight, type CardSize, getEnhancedCardLayout } from '@/lib/layout';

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
  marketing: '#f06292',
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

function getVimeoId(url: string): string | null {
  const match = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  return match ? match[1] : null;
}

export default function VideoHeadlineCard({ headline, onLike, onClick, isFullScreen = false }: VideoHeadlineCardProps) {
  const [showPlayer, setShowPlayer] = useState(false);

  const departmentColor = departmentColors[headline.department as keyof typeof departmentColors] || departmentColors.sales;
  const DepartmentIcon = departmentIcons[headline.department as keyof typeof departmentIcons] || departmentIcons.sales;
  const videoMedia = headline.media?.find(m => m.type === 'video' && m.url.includes('vimeo'));
  const vimeoId = videoMedia ? getVimeoId(videoMedia.url) : null;

  const cardSize: CardSize = headline.cardSize || 'medium';
  // Get enhanced layout for special card types (gallery-of-the-week, video-of-the-week)
    const enhancedLayout = getEnhancedCardLayout(cardSize, headline.cardType);
    const cardSizeClass = isFullScreen ? 'aspect-video min-h-[50vh] lg:min-h-[60vh]' : enhancedLayout.minHeightClass;
    const columnSpanClass = isFullScreen ? 'w-full' : enhancedLayout.columnSpanClass;
  const handleLike = (e: React.MouseEvent) => {
    e.stopPropagation();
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
    return null;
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
              <iframe
                src={`https://player.vimeo.com/video/${vimeoId}?autoplay=1&title=0&byline=0&portrait=0`}
                className="w-full h-full absolute inset-0"
                frameBorder="0"
                allow="autoplay; fullscreen; picture-in-picture"
                allowFullScreen
                title={headline.title}
              />
            ) : (
              <>
                <div
                  className="absolute inset-0 bg-cover bg-center"
                  style={{
                    backgroundImage: `url(https://vumbnail.com/${vimeoId}.jpg)`
                  }}
                />

                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

                {headline.cardType === 'video-of-the-week' && (
                  <div className="absolute top-3 left-3 z-30">
                    <Badge
                      className="bg-gradient-to-r from-red-500/30 to-pink-500/30 text-white border-white/30 backdrop-blur-md font-secondary font-bold flex items-center gap-1.5"
                      data-testid="badge-of-week-video"
                    >
                      <Video className="w-3.5 h-3.5" />
                      VIDEO OF THE WEEK
                    </Badge>
                  </div>
                )}

                {headline.cardType === 'gallery-of-the-week' && (
                  <div className="absolute top-3 left-3 z-30">
                    <Badge
                      className="bg-gradient-to-r from-purple-500/30 to-pink-500/30 text-white border-white/30 backdrop-blur-md font-secondary font-bold"
                      data-testid="badge-of-week-gallery"
                    >
                      GALLERY OF THE WEEK
                    </Badge>
                  </div>
                )}

                <button
                  onClick={handlePlayClick}
                  className="absolute inset-0 flex items-center justify-center group hover:scale-110 transition-transform duration-200"
                  aria-label="Play video"
                >
                  <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center border-2 border-white/30 group-hover:bg-white/30 transition-colors">
                    <Play className="w-6 h-6 text-white ml-1" />
                  </div>
                </button>

                {/* Title and Subtitle Overlay - Bottom */}
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4 z-10">
                  <div className="flex items-end justify-between">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-white text-lg leading-tight line-clamp-2">
                        {headline.title}
                      </h3>
                      {headline.subtitle && (
                        <p className="font-normal font-serif text-white/90 text-base mt-1">
                          {headline.subtitle}
                        </p>
                      )}
                    </div>
                    {/* Like Button */}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleLike}
                      className={`h-8 px-2 text-xs border-0 bg-white/20 hover:bg-white/30 transition-colors z-30 flex-shrink-0 ml-3 ${
                        headline.isLiked 
                          ? 'text-red-400 hover:text-red-300' 
                          : 'text-white hover:text-red-400'
                      }`}
                      data-testid={`button-like-video-${headline.id}`}
                    >
                      <Heart className={`w-3 h-3 mr-1 ${headline.isLiked ? 'fill-current' : ''}`} />
                      {headline.likes}
                    </Button>
                  </div>
                </div>
              </>
            )}
          </div>

          <CardContent className="p-4 flex-shrink-0">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex-1 min-w-0">
                <h3 className="text-lg font-semibold text-gray-900 line-clamp-2 mb-2">
                  {headline.title}
                </h3>

                <div className="flex items-center gap-2 mb-2">
                  <div
                    className="flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium text-white"
                    style={{ backgroundColor: departmentColor }}
                  >
                    <DepartmentIcon className="w-3 h-3" />
                    {headline.department}
                  </div>

                  <span className="text-xs text-gray-500">
                    {new Date(headline.createdAt).toLocaleDateString()}
                  </span>
                </div>

                <div 
                  className="text-sm text-gray-600 line-clamp-2"
                  dangerouslySetInnerHTML={{ __html: headline.content }}
                />
              </div>

              <Button
                variant="ghost"
                size="sm"
                onClick={handleLike}
                className="flex-shrink-0 p-1 h-8 w-8"
              >
                <Heart 
                  className={`w-4 h-4 ${headline.isLiked ? 'fill-red-500 text-red-500' : 'text-gray-400'}`} 
                />
              </Button>
            </div>

            <div className="flex items-center justify-between text-xs text-gray-500">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <Heart className="w-3 h-3" />
                  {headline.likes || 0}
                </span>
                <span className="flex items-center gap-1">
                  <Video className="w-3 h-3" />
                  {headline.commentCount || 0} comments
                </span>
              </div>

              <span>{new Date(headline.createdAt).toLocaleDateString()}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }