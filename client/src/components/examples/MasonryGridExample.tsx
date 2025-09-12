import MasonryGrid from '../MasonryGrid';
import { Card, CardContent } from '@/components/ui/card';

const mockCards = [
  { id: 1, height: 'h-32', content: 'Short card' },
  { id: 2, height: 'h-48', content: 'Medium card with more content' },
  { id: 3, height: 'h-24', content: 'Tiny' },
  { id: 4, height: 'h-64', content: 'Tall card with lots of content and details' },
  { id: 5, height: 'h-40', content: 'Regular card' },
  { id: 6, height: 'h-56', content: 'Another medium sized card' },
];

export default function MasonryGridExample() {
  return (
    <div className="p-4">
      <MasonryGrid>
        {mockCards.map((card) => (
          <Card key={card.id} className={`${card.height} mb-4`}>
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">Card {card.id}</p>
              <p className="font-medium">{card.content}</p>
            </CardContent>
          </Card>
        ))}
      </MasonryGrid>
    </div>
  );
}