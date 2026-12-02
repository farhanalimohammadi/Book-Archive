"use client";

interface TableWrapperProps {
  children: React.ReactNode;
}

export function TableWrapper({ children }: TableWrapperProps) {
  return (
    <div className="w-full overflow-x-auto my-6 -mx-6 px-6 md:mx-0 md:px-0">
      <div className="prose max-w-none">
        <div className="border border-divider rounded-lg overflow-hidden">
          {children}
        </div>
      </div>
    </div>
  );
}