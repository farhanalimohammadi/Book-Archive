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
  md: "h-2",
  lg: "h-3",
};

const colorClasses = {
  primary: "bg-accent",
  success: "bg-success",
  warning: "bg-warning",
};

export function ProgressBar({
  value,
  size = "md",
  showLabel = false,
  className = "",
  color = "primary",
}: ProgressBarProps) {
  const clampedValue = Math.max(0, Math.min(100, value));
  const rounded = Math.round(clampedValue);

  return (
    <div className={`w-full ${className}`}>
      <div className="flex items-center gap-2.5">
        <div
          className={`relative flex-1 overflow-hidden rounded-full bg-divider/70 ${sizeClasses[size]}`}
          role="progressbar"
          aria-valuenow={rounded}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`پیشرفت مطالعه: ${rounded} درصد`}
        >
          <div
            className={`${colorClasses[color]} h-full rounded-full transition-all duration-slow ease-out`}
            style={{ width: `${clampedValue}%` }}
          />
        </div>
        {showLabel && (
          <span className="text-xs font-mono font-medium text-secondary tabular-nums shrink-0 min-w-[2.5rem] text-left">
            {rounded}%
          </span>
        )}
      </div>
    </div>
  );
}
