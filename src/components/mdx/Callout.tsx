"use client";

interface CalloutProps {
  children: React.ReactNode;
  type?: "info" | "warning" | "danger" | "success" | "note";
  title?: string;
}

const typeStyles: Record<
  NonNullable<CalloutProps["type"]>,
  { bg: string; border: string; iconColor: string; icon: React.ReactNode }
> = {
  info: {
    bg: "bg-info-bg",
    border: "border-info",
    iconColor: "text-info",
    icon: (
      <svg className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  warning: {
    bg: "bg-warning-bg",
    border: "border-warning",
    iconColor: "text-warning",
    icon: (
      <svg className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      </svg>
    ),
  },
  danger: {
    bg: "bg-error-bg",
    border: "border-error",
    iconColor: "text-error",
    icon: (
      <svg className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      </svg>
    ),
  },
  success: {
    bg: "bg-success-bg",
    border: "border-success",
    iconColor: "text-success",
    icon: (
      <svg className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  note: {
    bg: "bg-accent-light/70",
    border: "border-accent",
    iconColor: "text-accent",
    icon: (
      <svg className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
      </svg>
    ),
  },
};

export function Callout({ children, type = "note", title }: CalloutProps) {
  const styles = typeStyles[type] ?? typeStyles.note;

  return (
    <div
      className={`relative my-6 p-4 sm:p-5 rounded-xl border-s-4 shadow-xs ${styles.bg} ${styles.border}`}
      role="note"
      aria-label={title ? `یادداشت: ${title}` : "یادداشت"}
    >
      <div className="flex items-start gap-3">
        <div className={`shrink-0 mt-1 ${styles.iconColor}`}>
          {styles.icon}
        </div>
        <div className="flex-1 min-w-0">
          {title && <p className="font-bold text-primary mb-1.5">{title}</p>}
          <div className="text-primary/95">{children}</div>
        </div>
      </div>
    </div>
  );
}
