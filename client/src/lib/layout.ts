// Centralized layout helpers for dynamic column spanning based on card size

export type CardSize = "small" | "medium" | "large" | "extra-large";
export type CardType = "regular" | "gallery-of-the-week" | "video-of-the-week" | "cover-photo";

export interface ColumnSpanConfig {
  base: number;
  md: number;
  lg: number;
}

/**
 * Maps card size to column span configuration for different breakpoints
 * - small: 1 column at all breakpoints
 * - medium: 1 column base, 1 column md+
 * - large: 1 column base, 2 columns md+
 * - extra-large: 1 column base, 2 columns md+, 2 columns lg+
 */
export function sizeToColSpan(size: CardSize = "medium"): ColumnSpanConfig {
  switch (size) {
    case "small":
      return { base: 1, md: 1, lg: 1 };
    case "medium":
      return { base: 1, md: 1, lg: 1 };
    case "large":
      return { base: 1, md: 2, lg: 2 };
    case "extra-large":
      return { base: 1, md: 2, lg: 2 };
    default:
      return { base: 1, md: 1, lg: 1 };
  }
}

/**
 * Converts card size to Tailwind CSS column span classes
 */
export function sizeToColClass(size: CardSize = "medium"): string {
  const config = sizeToColSpan(size);

  let classes = `col-span-${config.base}`;

  if (config.md !== config.base) {
    classes += ` md:col-span-${config.md}`;
  }

  if (config.lg !== config.md) {
    classes += ` lg:col-span-${config.lg}`;
  }

  return classes;
}

/**
 * Converts card size to masonry column span for TrueMasonryGrid
 * Returns 1 or 2 (max supported by current grid)
 */
export function sizeToMasonrySpan(size: CardSize = "medium"): 1 | 2 {
  switch (size) {
    case "large":
    case "extra-large":
      return 2;
    case "small":
    case "medium":
    default:
      return 1;
  }
}

/**
 * Maps card size to minimum height classes
 * This centralizes height logic that was previously scattered across components
 */
export function sizeToMinHeight(size: CardSize = "medium"): string {
  switch (size) {
    case "small":
      return "min-h-[200px]";
    case "medium":
      return "min-h-[280px]";
    case "large":
      return "min-h-[350px]";
    case "extra-large":
      return "min-h-[450px]";
    default:
      return "min-h-[280px]";
  }
}

/**
 * Enhanced layout logic for special card types
 * Gallery/Video of the Week cards get prominent sizing regardless of base cardSize
 */
export function getEnhancedCardLayout(
  cardSize: CardSize = "medium",
  cardType: CardType = "regular",
) {
  // Special featured cards get enhanced treatment
  if (cardType === "gallery-of-the-week" || cardType === "video-of-the-week") {
    // Video of the Week gets 2 columns, Gallery of the Week gets 1 column
    const shouldSpanTwoColumns = cardType === "video-of-the-week";
    
    return {
      columnSpanConfig: shouldSpanTwoColumns 
        ? { base: 1, md: 2, lg: 2 } // Video spans 2 columns on md+
        : { base: 1, md: 1, lg: 1 }, // Gallery stays 1 column
      columnSpanClass: shouldSpanTwoColumns
        ? "col-span-1 md:col-span-2 lg:col-span-2"
        : "col-span-1",
      masonrySpan: shouldSpanTwoColumns ? 2 as const : 1 as const,
      minHeightClass:
        cardType === "video-of-the-week" ? "aspect-video" : "min-h-[400px]", // Larger height for special cards      isSpecialFeatured: true
    };
  }

  // Regular cards use standard sizing logic
  const columnSpanConfig = sizeToColSpan(cardSize);
  return {
    columnSpanConfig,
    columnSpanClass: sizeToColClass(cardSize),
    masonrySpan: sizeToMasonrySpan(cardSize),
    minHeightClass: sizeToMinHeight(cardSize),
    isSpecialFeatured: false,
  };
}
