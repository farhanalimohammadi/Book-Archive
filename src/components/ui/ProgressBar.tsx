"use client";

interface ProgressBarProps {
  value: number; // 0-100
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  className?: string;
  color?: "primary" | "success" | "warning";
}

const sizeClasses = {
  sm: "h-1.5",
  md: "h-2.5",
  lg: "h-4",
};

const colorClasses = {
  primary: "bg-accent",
  success: "bg-success",
  warning: "bg-warning",
};

export function ProgressBar({ value, size = "md", showLabel = false, className = "", color = "primary" }: ProgressBarProps) {
  const clampedValue = Math.max(0, Math.min(100, value));

  return (
    <div className={`w-full ${className}`}>
      <div className="flex items-center gap-2 mb-1">
        <div className={`relative overflow-hidden rounded-full bg-tertiary/30 ${sizeClasses[size]}`}>
          <div
            className={`${colorClasses[color]} h-full rounded-full transition-all duration-300 ease-out`}
            style={{ width: `${clampedValue}%` }}
            role="progressbar"
            aria-valuenow={clampedValue}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`پیشرفت مطالعه: ${Math.round(clampedValue)} درصد`}
          />
        </div>
        {showLabel && (
          <span className="text-sm font-medium text-secondary w-12 text-left">
            {Math.round(clampedValue)}%
          </span>
        )}
      </div>
    </div>
  );
}