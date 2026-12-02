"use client";

interface TableWrapperProps {
  children: React.ReactNode;
}

export function TableWrapper({ children }: TableWrapperProps) {
  return (
    <div className="w-full overflow-x-auto my-6 rounded-xl border border-divider bg-surface shadow-xs">
      {children}
    </div>
  );
}
