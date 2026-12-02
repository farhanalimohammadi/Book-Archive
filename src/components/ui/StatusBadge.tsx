"use client";

interface StatusBadgeProps {
  status: "planned" | "in-progress" | "complete";
  size?: "sm" | "md";
  className?: string;
}

const statusLabels: Record<StatusBadgeProps["status"], string> = {
  planned: "به‌زودی",
  "in-progress": "در حال ترجمه",
  complete: "کامل",
};

const statusColors: Record<
  StatusBadgeProps["status"],
  { bg: string; text: string; border: string; dot: string }
> = {
  planned: {
    bg: "bg-warning-bg",
    text: "text-warning",
    border: "border-warning/30",
    dot: "bg-warning",
  },
  "in-progress": {
    bg: "bg-info-bg",
    text: "text-info",
    border: "border-info/30",
    dot: "bg-info",
  },
  complete: {
    bg: "bg-success-bg",
    text: "text-success",
    border: "border-success/30",
    dot: "bg-success",
  },
};

const sizeClasses = {
  sm: "px-2 py-0.5 text-xs",
  md: "px-2.5 py-1 text-xs sm:text-sm",
};

export function StatusBadge({ status, size = "md", className = "" }: StatusBadgeProps) {
  const colors = statusColors[status];
  const label = statusLabels[status];

  return (
    <span
      className={`badge ${colors.bg} ${colors.text} border ${colors.border} ${sizeClasses[size]} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${colors.dot}`} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
