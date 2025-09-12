import { useState } from 'react';
import { Heart, MessageCircle, Camera, Images } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import MediaCarousel, { MediaItem } from './MediaCarousel';

interface GalleryImage {
  id: string;
  url?: string; // Make optional since we might use media array instead
  alt: string;
  caption?: string;
  aspectRatio: 'portrait' | 'landscape' | 'square';
  photographer?: string;
  location?: string;
  media?: MediaItem[]; // Array of images for carousel
}

interface GalleryImageCardProps {
  image: GalleryImage;
  onLike?: (id: string) => void;
  onClick?: (image: GalleryImage) => void;
}

export default function GalleryImageCard({ image, onLike, onClick }: GalleryImageCardProps) {
  const [isLiked, setIsLiked] = useState(false);
  const [likes, setLikes] = useState(Math.floor(Math.random() * 50) + 10); // Random likes for demo

  const handleLike = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsLiked(!isLiked);
    setLikes(prev => isLiked ? prev - 1 : prev + 1);
    onLike?.(image.id);
  };

  // Determine if this is a multi-image gallery
  const hasMultipleImages = image.media && image.media.length > 1;
  const totalImages = image.media?.length || 1;

  // Determine card size based on aspect ratio
  const getCardClasses = () => {
    switch (image.aspectRatio) {
      case 'portrait':
        return 'col-span-1 row-span-2'; // 1 wide, 2 tall
      case 'landscape':
        return 'col-span-2 row-span-1'; // 2 wide, 1 tall
      case 'square':
        return 'col-span-1 row-span-1'; // 1 wide, 1 tall
      default:
        return 'col-span-1 row-span-1';
    }
  };

  return (
    <div
      className={`cursor-pointer ${getCardClasses()}`}
      onClick={() => onClick?.(image)}
      data-testid={`gallery-image-${image.id}`}
    >
      <Card className="bg-white border-0 shadow-lg hover-elevate transition-all duration-300 overflow-hidden relative group h-full">
        {/* MediaCarousel for multiple images, or single image background */}
        {hasMultipleImages ? (
          <MediaCarousel 
            media={image.media!}
            className="absolute inset-0"
            autoPlay={true}
            showControls={false} // Hide controls for cleaner gallery look
          />
        ) : (
          <div 
            className="absolute inset-0 bg-cover bg-center"
            style={{
              backgroundImage: `url(${image.media?.[0]?.url || image.url})`
            }}
          />
        )}
        
        {/* Clean Text Readability Overlay - Only at bottom */}
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/70 to-transparent" />
        
        {/* Gallery Watermark */}
        <div className="absolute top-4 right-4 pointer-events-none z-20">
          <Camera className="w-6 h-6 text-white/40" />
        </div>

        {/* Gallery Badge - Clean and Simple */}
        <div className="absolute top-4 left-4 z-20">
          <div className="bg-black/30 rounded-full px-3 py-1">
            <span className="text-xs text-white font-medium">
              {hasMultipleImages ? `${totalImages} Photos` : 'Gallery'}
            </span>
          </div>
        </div>
        
        {/* Content Overlay - Bottom */}
        <CardContent className="absolute inset-x-0 bottom-0 p-4 text-white z-30">
          <div className="grid grid-cols-[1fr_auto] items-end gap-3">
            {/* Caption and Details - Constrained Column */}
            <div className="min-w-0">
              {image.caption && (
                <p className="text-sm font-medium leading-5 mb-1 drop-shadow truncate">
                  {image.caption}
                </p>
              )}
              
              <div className="flex items-center gap-2 text-xs text-white/80 min-w-0 whitespace-nowrap overflow-hidden">
                {image.photographer && (
                  <span className="shrink-0">by {image.photographer}</span>
                )}
                {image.location && (
                  <>
                    {image.photographer && <span className="shrink-0">•</span>}
                    <span className="min-w-0 truncate">{image.location}</span>
                  </>
                )}
              </div>
            </div>

            {/* Like Button - Fixed Column */}
            <div className="shrink-0 justify-self-end">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLike}
                className={`shrink-0 h-8 px-2 text-xs border-0 bg-white/20 hover:bg-white/30 transition-colors ${
                  isLiked 
                    ? 'text-red-400 hover:text-red-300' 
                    : 'text-white hover:text-red-400'
                }`}
                data-testid={`button-like-gallery-${image.id}`}
              >
                <Heart className={`w-3 h-3 mr-1 ${isLiked ? 'fill-current' : ''}`} />
                {likes}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}