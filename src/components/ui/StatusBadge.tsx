"use client";

interface StatusBadgeProps {
  status: "planned" | "in-progress" | "complete";
  size?: "sm" | "md";
  className?: string;
}

const statusLabels: Record<string, string> = {
  planned: "به‌زودی",
  "in-progress": "در حال ترجمه",
  complete: "کامل",
};

const statusColors: Record<string, { bg: string; text: string; border: string }> = {
  planned: {
    bg: "bg-warning-bg",
    text: "text-warning",
    border: "border-warning",
  },
  "in-progress": {
    bg: "bg-info-bg",
    text: "text-info",
    border: "border-info",
  },
  complete: {
    bg: "bg-success-bg",
    text: "text-success",
    border: "border-success",
  },
};

const sizeClasses = {
  sm: "px-2 py-0.5 text-xs",
  md: "px-2.5 py-1 text-sm",
};

export function StatusBadge({ status, size = "md", className = "" }: StatusBadgeProps) {
  const colors = statusColors[status];
  const label = statusLabels[status];

  return (
    <span
      className={`badge ${colors.bg} ${colors.text} border ${colors.border}/30 ${sizeClasses[size]} ${className}`}
    >
      {label}
    </span>
  );
}