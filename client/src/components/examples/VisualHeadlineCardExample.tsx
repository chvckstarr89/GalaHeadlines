import VisualHeadlineCard, { type VisualHeadline } from '../VisualHeadlineCard';

const mockVisualHeadline: VisualHeadline = {
  id: '1',
  title: 'Breathtaking Wedding at Aria Minneapolis',
  subtitle: 'Golden Hour Magic',
  content: '<p>Our photography team captured <strong>stunning moments</strong> during this beautiful winter wedding. From intimate ceremony shots to breathtaking portraits during golden hour, every image tells the story of their perfect day.</p><p>The couple was absolutely thrilled with the creative angles and artistic composition that made their wedding gallery truly exceptional.</p>',
  department: 'photography',
  media: [
    {
      id: '1',
      type: 'image',
      url: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=800&h=600&fit=crop',
      alt: 'Wedding ceremony at Aria',
      caption: 'Elegant ceremony setup with stunning lighting',
      aspectRatio: 'landscape'
    },
    {
      id: '2',
      type: 'image',
      url: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=600&h=800&fit=crop',
      alt: 'Couple portrait',
      caption: 'Romantic portrait session during golden hour',
      aspectRatio: 'portrait'
    },
    {
      id: '3',
      type: 'image',
      url: 'https://images.unsplash.com/photo-1606216794074-735e91aa2c92?w=800&h=450&fit=crop',
      alt: 'Reception details',
      caption: 'Beautiful table settings and floral arrangements',
      aspectRatio: 'wide'
    }
  ],
  featured: true,
  likes: 34,
  isLiked: false,
  commentCount: 12,
  createdAt: new Date('2024-01-15'),
  ctaText: 'View Full Gallery',
  ctaUrl: 'https://example.com/gallery',
  cardSize: 'large'
};

export default function VisualHeadlineCardExample() {
  return (
    <div className="p-4 max-w-sm">
      <VisualHeadlineCard 
        headline={mockVisualHeadline}
        onLike={(id) => console.log('Liked:', id)}
        onComment={(id) => console.log('Comment on:', id)}
        onClick={(id) => console.log('Clicked:', id)}
      />
    </div>
  );
}