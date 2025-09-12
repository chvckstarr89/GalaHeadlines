import { useState } from 'react';
import FilterBar from '../FilterBar';

export default function FilterBarExample() {
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  return (
    <div className="min-h-screen bg-background">
      <FilterBar
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />
      <div className="p-8 pt-4">
        <div className="max-w-2xl mx-auto text-center">
          <p className="text-muted-foreground">Active Filter: <span className="font-medium">{activeFilter}</span></p>
          {searchQuery && (
            <p className="text-muted-foreground mt-2">Search: <span className="font-medium">"{searchQuery}"</span></p>
          )}
        </div>
      </div>
    </div>
  );
}