// components/CSSStarRating.tsx
import React from "react";

type CSSStarRatingProps = {
  rating: number;     // e.g., 3.98
  outOf?: number;     // default 5
  size?: number;      // px size for each star (default 20)
  gap?: number;       // px gap between stars (default 2)
  filledColor?: string;
  emptyColor?: string;
  showNumber?: boolean;
  className?: string;
};

export default function CSSStarRating({
  rating,
  outOf = 5,
  size = 20,
  gap = 2,
  filledColor = "#F5C518",  // gold
  emptyColor = "#3A3F46",   // slate/gray
  showNumber = true,
  className = "",
}: CSSStarRatingProps) {
  const safeRating = Math.max(0, Math.min(rating, outOf));

  // Create individual stars with proper fractional fill
  const renderStars = () => {
    const stars = [];
    
    for (let i = 0; i < outOf; i++) {
      const starRating = safeRating - i;
      let fillPercentage = 0;
      
      if (starRating >= 1) {
        fillPercentage = 100; // Full star
      } else if (starRating > 0) {
        fillPercentage = starRating * 100; // Partial star
      }
      // else fillPercentage = 0 (empty star)
      
      stars.push(
        <div
          key={i}
          style={{
            position: "relative",
            width: `${size}px`,
            height: `${size}px`,
            marginRight: i === outOf - 1 ? 0 : `${gap}px`,
          }}
        >
          {/* Background (empty) star */}
          <div
            style={{
              position: "absolute",
              width: "100%",
              height: "100%",
              background: emptyColor,
              clipPath: "polygon(50% 0%, 61.8% 35%, 100% 35%, 69.1% 56.5%, 80.9% 100%, 50% 76.5%, 19.1% 100%, 30.9% 56.5%, 0% 35%, 38.2% 35%)",
            }}
          />
          {/* Foreground (filled) star */}
          <div
            style={{
              position: "absolute",
              width: `${fillPercentage}%`,
              height: "100%",
              background: filledColor,
              clipPath: "polygon(50% 0%, 61.8% 35%, 100% 35%, 69.1% 56.5%, 80.9% 100%, 50% 76.5%, 19.1% 100%, 30.9% 56.5%, 0% 35%, 38.2% 35%)",
              overflow: "hidden",
            }}
          />
        </div>
      );
    }
    
    return stars;
  };

  return (
    <div 
      className={className}
      style={{ 
        display: "inline-flex", 
        alignItems: "center",
        gap: showNumber ? "8px" : "0"
      }} 
      aria-label={`${safeRating.toFixed(2)} out of ${outOf} stars`} 
      role="img"
    >
      {/* Star container */}
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
        }}
        aria-hidden="true"
      >
        {renderStars()}
      </div>
      
      {showNumber && (
        <span
          style={{
            fontVariantNumeric: "tabular-nums",
            lineHeight: 1,
            color: "currentColor",
            fontSize: `${Math.max(12, size * 0.8)}px`,
            fontWeight: "600"
          }}
        >
          {safeRating.toFixed(2)}
        </span>
      )}
    </div>
  );
}
