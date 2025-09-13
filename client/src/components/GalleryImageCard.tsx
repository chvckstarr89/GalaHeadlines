import { useState } from 'react';
import { Heart, MessageCircle, Camera, Images } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import MediaCarousel, { MediaItem } from './MediaCarousel';
import { sizeToColClass, sizeToMinHeight, type CardSize } from '@/lib/layout';

interface GalleryImage {
  id: string;
  url?: string; // Make optional since we might use media array instead
  alt: string;
  caption?: string;
  aspectRatio: 'portrait' | 'landscape' | 'square';
  photographer?: string;
  location?: string;
  media?: MediaItem[]; // Array of images for carousel
  cardSize?: CardSize; // For dynamic column spanning
}

interface GalleryImageCardProps {
  image: GalleryImage;
  onLike?: (id: string) => void;
  onClick?: (image: GalleryImage) => void;
}

export default function GalleryImageCard({ image, onLike, onClick }: GalleryImageCardProps) {
  const [isLiked, setIsLiked] = useState(false);
  const [likes, setLikes] = useState(Math.floor(Math.random() * 50) + 10); // Random likes for demo
  const [imageError, setImageError] = useState(false);

  const handleLike = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsLiked(!isLiked);
    setLikes(prev => isLiked ? prev - 1 : prev + 1);
    onLike?.(image.id);
  };

  // Determine if this is a multi-image gallery
  const hasMultipleImages = image.media && image.media.length > 1;
  const totalImages = image.media?.length || 1;

  // Prioritize cardSize over aspectRatio for column spanning
  const cardSize: CardSize = image.cardSize || 'medium';
  const columnSpanClass = sizeToColClass(cardSize);
  const minHeightClass = sizeToMinHeight(cardSize);
  
  // aspectRatio can still be used for other layout decisions if needed in the future
  // but column spanning is now controlled by cardSize through the centralized layout system

  return (
    <div
      className={`cursor-pointer ${columnSpanClass}`}
      onClick={() => onClick?.(image)}
      data-testid={`gallery-image-${image.id}`}
    >
      <Card className={`bg-card/95 border-0 shadow-lg hover-elevate transition-all duration-300 overflow-hidden relative group h-full ${minHeightClass}`}>
        {/* MediaCarousel for multiple images, or single image background */}
        {hasMultipleImages ? (
          <MediaCarousel 
            media={image.media!}
            className=""
            autoPlay={true}
            showControls={false} // Hide controls for cleaner gallery look
          />
        ) : imageError ? (
          <div className="absolute inset-0 bg-gray-200 flex items-center justify-center">
            <Camera className="w-12 h-12 text-gray-400" />
          </div>
        ) : (
          <>
            <div 
              className="absolute inset-0 bg-cover bg-center"
              style={{
                backgroundImage: `url(${image.media?.[0]?.url || image.url})`
              }}
            />
            <img 
              src={image.media?.[0]?.url || image.url}
              alt={image.alt}
              className="hidden"
              onError={() => setImageError(true)}
            />
          </>
        )}
        
        {/* Clean Text Readability Overlay - Only at bottom */}
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/70 to-transparent" />
        
        {/* Gallery Watermark */}
        <div className="absolute top-4 right-4 pointer-events-none z-20">
          <Camera className="w-5 h-5 sm:w-6 sm:h-6 lg:w-7 lg:h-7 text-white/40" />
        </div>

        
        {/* Content Overlay - Bottom */}
        <CardContent className="absolute inset-x-0 bottom-0 p-3 sm:p-4 lg:p-6 text-white z-30">
          <div className="flex items-center justify-end">
            {/* Like Button */}
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLike}
              className={`h-8 px-2 text-xs border-0 bg-white/20 hover:bg-white/30 transition-colors ${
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
        </CardContent>
      </Card>
    </div>
  );
}