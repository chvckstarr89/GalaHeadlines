import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence, PanInfo } from 'framer-motion';
import { ChevronLeft, ChevronRight, Play, Pause, Volume2, VolumeX, Camera } from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface MediaItem {
  id: string;
  type: 'image' | 'video';
  url: string;
  thumbnail?: string;
  alt: string;
  caption?: string;
  aspectRatio?: 'square' | 'landscape' | 'portrait' | 'wide';
}

interface MediaCarouselProps {
  media: MediaItem[];
  className?: string;
  autoPlay?: boolean;
  showControls?: boolean;
}

const aspectRatioClasses = {
  square: 'aspect-square',
  landscape: 'aspect-[4/3]',
  portrait: 'aspect-[3/4]',
  wide: 'aspect-video'
};

export default function MediaCarousel({ 
  media, 
  className = "", 
  autoPlay = true, 
  showControls = true 
}: MediaCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [dragConstraints, setDragConstraints] = useState({ left: 0, right: 0 });
  const autoAdvanceTimer = useState<NodeJS.Timeout | null>(null)[0];
  const [imageErrors, setImageErrors] = useState<Set<string>>(new Set());

  const currentItem = media[currentIndex];
  const hasMultipleItems = media.length > 1;

  const goToNext = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % media.length);
  }, [media.length]);

  const goToPrevious = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + media.length) % media.length);
  }, [media.length]);

  const goToIndex = (index: number) => {
    setCurrentIndex(index);
  };

  // Auto-advance for images (hold for extra 2 seconds) - pause on hover
  useEffect(() => {
    if (!autoPlay || media.length <= 1 || currentItem.type === 'video' || isHovered) return;

    const timer = setTimeout(goToNext, 6000); // Added 2 extra seconds
    return () => clearTimeout(timer);
  }, [currentIndex, autoPlay, currentItem.type, goToNext, media.length, isHovered]);

  // Handle swipe gestures
  const handleDragEnd = (event: any, info: PanInfo) => {
    const swipeThreshold = 50;
    
    if (info.offset.x > swipeThreshold) {
      goToPrevious();
    } else if (info.offset.x < -swipeThreshold) {
      goToNext();
    }
  };

  if (!media || media.length === 0) return null;

  const aspectRatio = currentItem.aspectRatio || 'landscape';

  return (
    <div 
      className={`absolute inset-0 overflow-hidden ${className}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="relative w-full h-full">
        <AnimatePresence>
          <motion.div
            key={currentIndex}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ 
              duration: 2.4, 
              ease: [0.25, 0.46, 0.45, 0.94],
              opacity: { duration: 2.4 }
            }}
            className="absolute inset-0"
            drag={hasMultipleItems ? "x" : false}
            dragConstraints={dragConstraints}
            dragElastic={0.1}
            onDragEnd={handleDragEnd}
          >
            {currentItem.type === 'image' ? (
              imageErrors.has(currentItem.url) ? (
                <div className="w-full h-full bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
                  <Camera className="w-16 h-16 text-gray-400" data-testid="camera-placeholder" />
                </div>
              ) : (
                <motion.img
                  src={currentItem.url}
                  alt={currentItem.alt}
                  className="w-full h-full object-cover"
                  loading="lazy"
                  initial={{ scale: 1.08 }}
                  animate={{ 
                    scale: 1.15
                  }}
                  transition={{
                    duration: 10,
                    ease: "easeOut"
                  }}
                  onError={() => {
                    setImageErrors(prev => new Set(prev).add(currentItem.url));
                  }}
                />
              )
            ) : currentItem.url.includes('vimeo.com') ? (
              // Vimeo iframe embed
              <iframe
                src={`https://player.vimeo.com/video/${currentItem.url.match(/vimeo\.com\/(?:video\/)?(\d+)/)?.[1]}?autoplay=${isPlaying ? 1 : 0}&muted=${isMuted ? 1 : 0}&title=0&byline=0&portrait=0`}
                className="w-full h-full"
                frameBorder="0"
                allow="autoplay; fullscreen; picture-in-picture"
                allowFullScreen
                loading="lazy"
              />
            ) : (
              // Regular HTML5 video
              <video
                src={currentItem.url}
                poster={currentItem.thumbnail}
                className="w-full h-full object-cover"
                controls={false}
                muted={isMuted}
                autoPlay={isPlaying}
                loop
                playsInline
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
              />
            )}
          </motion.div>
        </AnimatePresence>

        {/* Navigation Arrows */}
        {hasMultipleItems && showControls && (
          <>
            <Button
              variant="ghost"
              size="icon"
              className="absolute left-4 top-1/2 -translate-y-1/2 bg-black/20 hover:bg-black/40 text-white backdrop-blur-sm z-20"
              onClick={(e) => {
                e.stopPropagation();
                goToPrevious();
              }}
              data-testid="button-carousel-previous"
            >
              <ChevronLeft className="w-5 h-5" />
            </Button>
            
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-[66px] top-1/2 -translate-y-1/2 bg-black/20 hover:bg-black/40 text-white backdrop-blur-sm z-20"
              onClick={(e) => {
                e.stopPropagation();
                goToNext();
              }}
              data-testid="button-carousel-next"
            >
              <ChevronRight className="w-5 h-5" />
            </Button>
          </>
        )}

        {/* Video Controls */}
        {currentItem.type === 'video' && showControls && (
          <div className="absolute bottom-4 left-4 right-4 flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="bg-black/40 hover:bg-black/60 text-white backdrop-blur-sm"
              onClick={() => {
                const video = document.querySelector(`video[src="${currentItem.url}"]`) as HTMLVideoElement;
                if (video) {
                  if (isPlaying) {
                    video.pause();
                  } else {
                    video.play();
                  }
                }
              }}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </Button>
            
            <Button
              variant="ghost"
              size="icon"
              className="bg-black/40 hover:bg-black/60 text-white backdrop-blur-sm"
              onClick={() => setIsMuted(!isMuted)}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </Button>
          </div>
        )}

        {/* Modern Expanding Progress Indicator */}
        {hasMultipleItems && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1 z-10">
            {media.map((_, index) => (
              <button
                key={index}
                onClick={(e) => {
                  e.stopPropagation();
                  goToIndex(index);
                }}
                className="relative h-1 bg-white/30 rounded-full transition-all duration-300 hover:bg-white/50"
                style={{
                  width: index === currentIndex ? '24px' : '8px',
                }}
                aria-label={`Go to media ${index + 1}`}
                data-testid={`button-carousel-dot-${index}`}
              >
                {index === currentIndex && (
                  <div className="absolute inset-0 bg-white rounded-full transition-all duration-300" />
                )}
              </button>
            ))}
          </div>
        )}

        {/* Caption */}
        {currentItem.caption && (
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-4 pt-8">
            <p className="text-white text-sm font-medium">
              {currentItem.caption}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}