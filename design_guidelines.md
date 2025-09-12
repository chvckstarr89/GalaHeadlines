# Bellagala Weekly Headlines Design Guidelines

## Design Approach
**Pinterest-Inspired Content Discovery Platform** - Drawing from Pinterest's engaging masonry layout with custom Bellagala branding. This creates a dynamic content discovery experience that transforms traditional dashboard consumption into engaging exploration.

## Core Design Elements

### A. Color Palette
**Primary Brand Colors:**
- Deep Purple: 270 80% 25% (primary brand)
- Bright Purple: 280 90% 65% (interactive elements)
- Pink Accent: 320 85% 70% (highlights)
- Sky Blue: 200 85% 75% (secondary accents)

**Gradients:**
- Primary gradient: Deep purple → bright purple → pink → sky blue
- Card overlays: Subtle purple to transparent
- Category-specific gradients for content differentiation

**Content Category Colors:**
- Wow Factors: Purple gradient background
- Announcements: Blue-tinted cards
- Sales Wins: Green accent borders
- Reviews: Gold star highlights

### B. Typography
**Font System:** Google Fonts via CDN
- Primary: Inter (headings, UI elements)
- Secondary: Source Sans Pro (body text)
- Accent: Poppins (special headings)

**Hierarchy:**
- Hero titles: 3xl-4xl weight-bold
- Card titles: xl weight-semibold
- Body text: base weight-normal
- Captions: sm weight-medium

### C. Layout System
**Spacing Primitives:** Tailwind units of 2, 4, 6, 8, 12
- Component padding: p-4, p-6
- Section margins: m-8, m-12
- Card spacing: gap-4
- Button padding: px-6, py-2

**Masonry Layout:**
- Desktop: 4 columns
- Tablet: 3 columns
- Mobile: 2 columns
- Phone: 1 column

### D. Component Library

**Core UI Elements:**
- Floating action buttons with purple gradients
- Outline buttons with blurred backgrounds on images
- Badge system for categories and departments
- Star rating components for reviews
- Progress bars for sales metrics

**Navigation:**
- Top header with role-based menu
- Floating filter chips
- Breadcrumb navigation for admin sections

**Content Cards:**
- Variable height masonry cards (150px-400px)
- Hover lift effects with subtle shadows
- Corner radius: rounded-lg
- Category-specific styling and gradients

**Data Displays:**
- Chart components for sales performance
- Metric cards with large numbers
- Progress indicators with gradient fills
- Timeline views for week management

**Overlays:**
- Modal dialogs for editing content
- Slide-over panels for admin tasks
- Toast notifications for feedback
- Loading skeletons for content

### E. Animations
**Minimal Motion Strategy:**
- Staggered card entrance animations (0.1s delays)
- Smooth hover lifts (transform scale-105)
- Page transitions with fade effects
- Loading shimmer effects for content

## Images

**No Large Hero Image** - This application focuses on content discovery through the masonry layout rather than traditional hero sections.

**Content Images:**
- User-uploaded images within cards (aspect-ratio varies)
- Company logos and headshots in review cards
- Product/service images in sales win announcements
- Department icons for category filtering

**Image Treatment:**
- Rounded corners (rounded-md) for all content images
- Subtle overlays for text readability
- Responsive sizing within masonry constraints
- Lazy loading for performance optimization

## Key Design Principles

1. **Content-First Discovery** - The masonry layout prioritizes content variety and visual interest over rigid structure
2. **Brand Consistency** - Purple-to-blue gradient system maintains Bellagala identity throughout
3. **Role-Based Experience** - Visual cues differentiate admin capabilities from contributor views
4. **Performance-Minded** - Virtualization and lazy loading ensure smooth scrolling with large content volumes
5. **Mobile-Responsive** - Column count adapts gracefully across all device sizes

## Accessibility Considerations
- High contrast ratios maintained across all gradient backgrounds
- Focus indicators visible on all interactive elements
- Screen reader support for content categories and filters
- Keyboard navigation through masonry grid items