import { useState } from 'react';
import AdminModal from '../AdminModal';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function AdminModalExample() {
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<'create' | 'edit'>('create');
  const [contentType, setContentType] = useState<'headline' | 'review' | 'sales' | 'week'>('headline');

  const openModal = (newMode: 'create' | 'edit', newContentType: typeof contentType) => {
    setMode(newMode);
    setContentType(newContentType);
    setIsOpen(true);
  };

  return (
    <div className="p-8 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Admin Modal Demo</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Button 
              onClick={() => openModal('create', 'headline')}
              variant="outline"
            >
              Create Headline
            </Button>
            <Button 
              onClick={() => openModal('edit', 'headline')}
              variant="outline"
            >
              Edit Headline
            </Button>
            <Button 
              onClick={() => openModal('create', 'review')}
              variant="outline"
            >
              Create Review
            </Button>
            <Button 
              onClick={() => openModal('create', 'sales')}
              variant="outline"
            >
              Create Sales
            </Button>
          </div>
        </CardContent>
      </Card>

      <AdminModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        mode={mode}
        contentType={contentType}
      />
    </div>
  );
}