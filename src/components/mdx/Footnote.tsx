"use client";

interface FootnoteProps {
  id: string;
  children: React.ReactNode;
}

export function Footnote({ id, children }: FootnoteProps) {
  return (
    <aside className="mt-8 pt-4 border-t border-divider" id={`footnote-${id}`}>
      <ol className="space-y-2">
        <li id={`fn-${id}`} className="text-sm text-secondary">
          <sup className="font-mono">[{id}]</sup>&nbsp;
          {children}
          <a
            href={`#fnref-${id}`}
            className="ml-1 text-accent hover:underline"
            aria-label={`بازگشت به référence ${id}`}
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
    <sup>
      <a
        href={`#fn-${id}`}
        id={`fnref-${id}`}
        className="text-accent hover:underline font-mono text-sm"
        aria-describedby={`footnote-${id}`}
      >
        [{id}]
      </a>
    </sup>
  );
}