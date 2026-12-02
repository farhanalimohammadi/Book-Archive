import Link from "next/link";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
  className?: string;
}

export function Breadcrumb({ items, className = "" }: BreadcrumbProps) {
  return (
    <nav aria-label="Breadcrumb" className={`${className}`}>
      <ol className="flex flex-wrap items-center gap-2 text-sm text-secondary" role="list">
        {items.map((item, index) => (
          <li key={index} className="flex items-center gap-2">
            {index > 0 && (
              <span aria-hidden="true" className="text-tertiary">
                /
              </span>
            )}
            {item.href ? (
              <Link
                href={item.href}
                className="hover:underline text-secondary hover:text-primary transition-fast"
              >
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="font-medium text-primary">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}