import { useState } from 'react';
import FloatingActionButton from '../FloatingActionButton';

export default function FloatingActionButtonExample() {
  const [clickCount, setClickCount] = useState(0);

  return (
    <div className="min-h-screen bg-background relative p-8">
      <div className="max-w-2xl mx-auto text-center">
        <h2 className="text-2xl font-bold mb-4">Floating Action Button Demo</h2>
        <p className="text-muted-foreground mb-8">
          Click the floating button to see it in action!
        </p>
        <div className="bg-card p-4 rounded-lg border">
          <p className="text-sm">Button clicked: <span className="font-bold">{clickCount}</span> times</p>
        </div>
      </div>
      
      <FloatingActionButton
        onClick={() => {
          setClickCount(prev => prev + 1);
          console.log('FAB clicked!');
        }}
        variant="create"
      />
    </div>
  );
}