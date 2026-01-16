function Star({ fill }: { fill: number }) {
  return (
    <div className="relative w-4 h-4">
      {/* Background (unfilled) star - white */}
      <div
        className="absolute w-full h-full bg-white dark:bg-white"
        style={{
          clipPath: "polygon(50% 0%, 61.8% 35%, 100% 35%, 69.1% 56.5%, 80.9% 100%, 50% 76.5%, 19.1% 100%, 30.9% 56.5%, 0% 35%, 38.2% 35%)"
        }}
      />
      {/* Foreground (filled) star - gold */}
      <div
        className="absolute h-full bg-yellow-400 top-0 left-0"
        style={{
          width: `${fill}%`,
          clipPath: "polygon(50% 0%, 61.8% 35%, 100% 35%, 69.1% 56.5%, 80.9% 100%, 50% 76.5%, 19.1% 100%, 30.9% 56.5%, 0% 35%, 38.2% 35%)",
          overflow: "hidden"
        }}
      />
    </div>
  );
}

export default function StarRating({
  rating,
  ratingCount,
  showCount = true,
  size = 16
}: {
  rating: number | string;
  ratingCount?: number | string;
  showCount?: boolean;
  size?: number;
}) {
  const numericRating = typeof rating === 'string' ? parseFloat(rating) : rating;
  const count = typeof ratingCount === 'string' ? parseInt(ratingCount) : ratingCount;

  // Clamp rating between 0 and 5
  const clampedRating = Math.max(0, Math.min(5, numericRating || 0));

  return (
    <div className="flex items-center gap-1.5">
      <div className="flex gap-0.5" style={{ fontSize: 0 }}>
        {[0, 1, 2, 3, 4].map(i => {
          const fill = Math.max(0, Math.min(100, (clampedRating - i) * 100));
          return (
            <div key={i} style={{ width: `${size}px`, height: `${size}px` }}>
              <Star fill={fill} />
            </div>
          );
        })}
      </div>
      {showCount && (
        <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 tabular-nums">
          {clampedRating.toFixed(2)}
          {count !== undefined && count > 0 && (
            <span className="text-gray-500 dark:text-gray-400 font-normal ml-0.5">
              ({count})
            </span>
          )}
        </span>
      )}
    </div>
  );
}
