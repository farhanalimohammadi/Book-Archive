"use client";

interface ProgressRingProps {
  value: number; // 0-100
  size?: number; // diameter in pixels
  strokeWidth?: number;
  showLabel?: boolean;
  className?: string;
  color?: "primary" | "success" | "warning";
}

const colorClasses = {
  primary: "stroke-accent",
  success: "stroke-success",
  warning: "stroke-warning",
};

const trackColorClasses = {
  primary: "stroke-accent/20",
  success: "stroke-success/20",
  warning: "stroke-warning/20",
};

export function ProgressRing({
  value,
  size = 48,
  strokeWidth = 4,
  showLabel = true,
  className = "",
  color = "primary",
}: ProgressRingProps) {
  const clampedValue = Math.max(0, Math.min(100, value));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clampedValue / 100) * circumference;

  return (
    <div className={`relative inline-flex items-center justify-center ${className}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="transform -rotate-90" role="img" aria-label={`پیشرفت مطالعه: ${Math.round(clampedValue)} درصد`}>
        <circle
          className={trackColorClasses[color]}
          strokeWidth={strokeWidth}
          stroke="currentColor"
          fill="transparent"
          r={radius}
          cx={size / 2}
          cy={size / 2}
        />
        <circle
          className={`${colorClasses[color]} transition-all duration-500 ease-out`}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          stroke="currentColor"
          fill="transparent"
          r={radius}
          cx={size / 2}
          cy={size / 2}
        />
      </svg>
      {showLabel && (
        <span className="absolute text-center" style={{ fontSize: size * 0.18 }}>
          <span className="font-semibold text-primary">{Math.round(clampedValue)}%</span>
        </span>
      )}
    </div>
  );
}