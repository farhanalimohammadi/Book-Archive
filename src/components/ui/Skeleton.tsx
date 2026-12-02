"use client";

interface SkeletonProps {
  variant?: "text" | "card" | "circular" | "rectangular";
  className?: string;
  width?: string | number;
  height?: string | number;
  lines?: number;
}

export function Skeleton({
  variant = "text",
  className = "",
  width,
  height,
  lines = 1,
}: SkeletonProps) {
  const baseStyle: React.CSSProperties = {
    width: typeof width === "number" ? `${width}px` : width,
    height: typeof height === "number" ? `${height}px` : height,
  };

  if (variant === "circular") {
    return (
      <div
        className={`skeleton rounded-full ${className}`}
        style={{ ...baseStyle, width: width || 40, height: height || 40 }}
      />
    );
  }

  if (variant === "card") {
    return (
      <div className={`skeleton rounded-xl ${className}`} style={baseStyle} />
    );
  }

  if (variant === "rectangular") {
    return (
      <div className={`skeleton rounded-lg ${className}`} style={baseStyle} />
    );
  }

  // Text variant - multiple lines
  return (
    <div className={`${className}`} style={baseStyle}>
      {Array.from({ length: lines }, (_, i) => (
        <div
          key={i}
          className={`skeleton rounded h-4 ${i === lines - 1 ? "w-3/4" : "w-full"} mb-2`}
        />
      ))}
    </div>
  );
}