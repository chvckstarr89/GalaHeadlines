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
        
        {/* Subtle Dark Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-80 group-hover:opacity-90 transition-opacity" />
        
        {/* Gallery Watermark */}
        <div className="absolute top-4 right-4 pointer-events-none opacity-30">
          <Camera className="w-8 h-8 text-white" />
        </div>

        {/* Gallery Badge with Image Count */}
        <div className="absolute top-4 left-4 flex gap-2">
          <div className="bg-white/20 backdrop-blur-md rounded-full px-3 py-1 border border-white/30">
            <span className="text-xs text-white font-medium uppercase tracking-wider">
              Gallery
            </span>
          </div>
          {hasMultipleImages && (
            <Badge className="bg-white/20 text-white border-white/30 backdrop-blur-md">
              <Images className="w-3 h-3 mr-1" />
              {totalImages}
            </Badge>
          )}
        </div>
        
        {/* Content Overlay - Bottom */}
        <CardContent className="absolute inset-x-0 bottom-0 p-4 text-white z-10">
          <div className="flex items-end justify-between">
            {/* Caption and Details */}
            <div className="flex-1">
              {image.caption && (
                <p className="text-sm font-medium mb-1 drop-shadow">
                  {image.caption}
                </p>
              )}
              
              <div className="flex items-center gap-3 text-xs text-white/80">
                {image.photographer && (
                  <span>by {image.photographer}</span>
                )}
                {image.location && (
                  <span>• {image.location}</span>
                )}
              </div>
            </div>

            {/* Like Button */}
            <div className="ml-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLike}
                className={`h-8 px-2 text-xs border-0 bg-white/10 backdrop-blur-sm hover:bg-white/20 ${
                  isLiked 
                    ? 'text-red-400 hover:text-red-300' 
                    : 'text-white/80 hover:text-red-400'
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