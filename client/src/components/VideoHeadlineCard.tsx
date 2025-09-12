import { useState } from 'react';
import { Heart, MessageCircle, Sparkles, Play } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { type VisualHeadline } from './VisualHeadlineCard';

interface VideoHeadlineCardProps {
  headline: VisualHeadline;
  onLike: (id: string) => void;
  onComment: (id: string) => void;
  onClick: (headline: VisualHeadline) => void;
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

// Extract Vimeo video ID from URL
function getVimeoId(url: string): string | null {
  const match = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  return match ? match[1] : null;
}

export default function VideoHeadlineCard({ headline, onLike, onComment, onClick }: VideoHeadlineCardProps) {
  const [isLiked, setIsLiked] = useState(headline.isLiked);
  const [showPlayer, setShowPlayer] = useState(false);
  
  const departmentColor = departmentColors[headline.department as keyof typeof departmentColors] || departmentColors.sales;
  const videoMedia = headline.media?.find(m => m.type === 'video' && m.url.includes('vimeo'));
  const vimeoId = videoMedia ? getVimeoId(videoMedia.url) : null;

  const handleLike = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsLiked(!isLiked);
    onLike(headline.id);
  };

  const handleComment = (e: React.MouseEvent) => {
    e.stopPropagation();
    onComment(headline.id);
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
      className="cursor-pointer col-span-1 md:col-span-2"
      onClick={() => onClick(headline)}
      data-testid={`card-video-${headline.id}`}
    >
      <Card className="bg-white border border-gray-200 shadow-sm hover-elevate transition-all duration-200 overflow-hidden aspect-video relative group">
        {showPlayer ? (
          // Full Vimeo Player
          <iframe
            src={`https://player.vimeo.com/video/${vimeoId}?autoplay=1&title=0&byline=0&portrait=0`}
            className="w-full h-full"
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
            
            {/* Content Overlay */}
            <CardContent className="absolute inset-0 p-6 flex flex-col justify-between text-white z-10">
              {/* Top Section - Department & Featured */}
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <div 
                    className="w-2 h-2 rounded-full bg-white/70"
                  />
                  <span className="text-xs text-white/70 font-medium uppercase">
                    {headline.department.replace('-', ' ')}
                  </span>
                </div>
                
                {headline.featured && (
                  <Sparkles className="w-5 h-5" style={{ color: departmentColor }} />
                )}
              </div>

              {/* Center Play Button */}
              <div className="absolute inset-0 flex items-center justify-center">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handlePlayClick}
                  className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm border border-white/30 hover:bg-white/30 hover:scale-110 transition-all"
                  data-testid={`button-play-${headline.id}`}
                >
                  <Play className="w-8 h-8 text-white ml-1" />
                </Button>
              </div>

              {/* Bottom Section - Content & Engagement */}
              <div>
                <div className="mb-4">
                  <h3 className="text-2xl font-bold leading-tight mb-2 text-white">
                    {headline.title}
                  </h3>
                  
                  {headline.subtitle && (
                    <p className="text-sm text-white/80 line-clamp-2">
                      {headline.subtitle}
                    </p>
                  )}
                  
                  <div className="text-xs text-white/60 mt-2">
                    {headline.createdAt.toLocaleDateString('en-US', { 
                      month: 'short', 
                      day: 'numeric' 
                    })} • Video
                  </div>
                </div>

                {/* Engagement Footer */}
                <div className="flex items-center justify-end">
                  <div className="flex items-center gap-3">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleLike}
                      className={`h-8 px-2 text-xs border-0 ${
                        isLiked 
                          ? 'text-red-400 hover:text-red-300' 
                          : 'text-white/60 hover:text-red-400'
                      }`}
                      data-testid={`button-like-${headline.id}`}
                    >
                      <Heart className={`w-3 h-3 mr-1.5 ${isLiked ? 'fill-current' : ''}`} />
                      {headline.likes}
                    </Button>
                    
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleComment}
                      className="h-8 px-2 text-xs text-white/60 hover:text-blue-400 border-0"
                      data-testid={`button-comment-${headline.id}`}
                    >
                      <MessageCircle className="w-3 h-3 mr-1.5" />
                      {headline.commentCount}
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </>
        )}
      </Card>
    </div>
  );
}