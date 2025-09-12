import MediaCarousel, { type MediaItem } from '../MediaCarousel';

const mockMedia: MediaItem[] = [
  {
    id: '1',
    type: 'image',
    url: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=800&h=600&fit=crop',
    alt: 'Beautiful wedding ceremony',
    caption: 'Outdoor ceremony with stunning floral arrangements',
    aspectRatio: 'landscape'
  },
  {
    id: '2',
    type: 'image',
    url: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=600&h=800&fit=crop',
    alt: 'Wedding portrait',
    caption: 'Romantic couple portrait during golden hour',
    aspectRatio: 'portrait'
  },
  {
    id: '3',
    type: 'image',
    url: 'https://images.unsplash.com/photo-1606216794074-735e91aa2c92?w=800&h=450&fit=crop',
    alt: 'Reception details',
    caption: 'Elegant table setting with candlelit ambiance',
    aspectRatio: 'wide'
  }
];

export default function MediaCarouselExample() {
  return (
    <div className="p-4 max-w-2xl mx-auto space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-3">Landscape Media Carousel</h3>
        <MediaCarousel media={mockMedia} />
      </div>
      
      <div>
        <h3 className="text-lg font-semibold mb-3">Square Format</h3>
        <MediaCarousel 
          media={mockMedia.map(m => ({ ...m, aspectRatio: 'square' }))} 
          className="max-w-md"
        />
      </div>
    </div>
  );
}