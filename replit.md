# Bellagala Weekly Headlines

## Overview

Bellagala Weekly Headlines is a Pinterest-style content discovery platform designed for internal company communications. The application features a dynamic masonry layout for displaying weekly company highlights, sales performance metrics, team achievements, and client reviews. Built with React, TypeScript, and modern web technologies, it provides an engaging visual interface for employees to stay updated with company news and celebrate successes across different departments.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript for type safety and modern development
- **Routing**: Wouter for lightweight client-side routing
- **UI Components**: Radix UI primitives with shadcn/ui component library for consistent design
- **Styling**: Tailwind CSS with custom brand colors and responsive design system
- **Layout System**: Pinterest-inspired masonry grid using react-masonry-css
- **Animation**: Framer Motion for smooth transitions and micro-interactions
- **State Management**: TanStack React Query for server state and caching

### Design System
- **Color Palette**: Custom Bellagala brand colors (deep purple, bright purple, pink accent, sky blue)
- **Typography**: Google Fonts (Inter, Source Sans Pro, Poppins) loaded via CDN
- **Responsive Breakpoints**: 4 columns (desktop), 3 columns (tablet), 2 columns (mobile), 1 column (phone)
- **Component Structure**: Modular card-based components for headlines, reviews, and sales metrics

### Content Management
- **Content Types**: Headlines, reviews, sales metrics, and performance data
- **Department Categories**: Photography, videography, wow factors, sales, marketing, operations, HR, company
- **Rich Content**: Support for images, videos, and rich text editing
- **Filtering System**: Real-time search and department-based filtering

### Media Handling
- **Image Support**: Multiple aspect ratios (square, landscape, portrait, wide)
- **Video Integration**: Embedded video players with custom controls
- **Carousel System**: Multi-media carousels for content with multiple assets
- **Lazy Loading**: Performance optimization for media-heavy content

### Backend Architecture
- **Server Framework**: Express.js with TypeScript
- **Database Layer**: Drizzle ORM with PostgreSQL schema definitions
- **Database Provider**: Neon serverless PostgreSQL for scalable cloud database
- **Session Management**: Express sessions with PostgreSQL storage
- **API Design**: RESTful endpoints with proper error handling and logging

### Build System
- **Bundler**: Vite for fast development and optimized production builds
- **Development**: Hot module replacement with runtime error overlay
- **Production**: ESBuild for server bundling and optimized client builds
- **Type Checking**: Strict TypeScript configuration with path mapping

## External Dependencies

### Database
- **Neon PostgreSQL**: Serverless database for storing application data
- **Connection Pooling**: Managed connections for optimal performance

### UI Libraries
- **Radix UI**: Accessible component primitives for dialogs, dropdowns, and form elements
- **shadcn/ui**: Pre-built component library with consistent styling
- **Framer Motion**: Animation library for smooth interactions and transitions
- **react-masonry-css**: Pinterest-style masonry grid layout

### Development Tools
- **Replit Integration**: Development environment with live preview and collaboration
- **Vite Plugins**: Runtime error modal and cartographer for enhanced development experience
- **Google Fonts**: Inter, Source Sans Pro, and Poppins font families

### Additional Services
- **React Query**: Data fetching, caching, and synchronization
- **Wouter**: Lightweight routing solution
- **date-fns**: Date manipulation and formatting utilities
- **Quill.js**: Rich text editor for content creation (via CDN)