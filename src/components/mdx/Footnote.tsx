"use client";

interface FootnoteProps {
  id: string;
  children: React.ReactNode;
}

export function Footnote({ id, children }: FootnoteProps) {
  return (
    <aside className="mt-7 pt-4 border-t border-divider/80" id={`footnote-${id}`}>
      <ol className="space-y-2 list-none p-0 m-0">
        <li id={`fn-${id}`} className="text-xs sm:text-sm text-secondary leading-relaxed">
          <sup className="font-mono text-accent font-semibold me-1.5">[{id}]</sup>
          <span>{children}</span>
          <a
            href={`#fnref-${id}`}
            className="ms-1.5 inline-flex items-center text-accent hover:text-accent-hover no-underline hover:underline"
            aria-label={`بازگشت به ارجاع ${id}`}
            title="بازگشت به متن"
          >
            ↩
          </a>
        </li>
      </ol>
    </aside>
  );
}

interface FootnoteRefProps {
  id: string;
}

export function FootnoteRef({ id }: FootnoteRefProps) {
  return (
    <sup className="mx-0.5">
      <a
        href={`#fn-${id}`}
        id={`fnref-${id}`}
        className="text-accent hover:text-accent-hover no-underline hover:underline font-mono text-xs font-semibold px-0.5"
        aria-describedby={`footnote-${id}`}
      >
        [{id}]
      </a>
    </sup>
  );
}
