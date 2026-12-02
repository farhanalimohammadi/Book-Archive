import { BookPage } from "./BookPage";
import { Callout } from "./mdx/Callout";
import { TableWrapper } from "./mdx/TableWrapper";
import { Footnote, FootnoteRef } from "./mdx/Footnote";
import { ImageWithCaption } from "./mdx/ImageWithCaption";

export const mdxComponents = {
  BookPage,
  Callout,
  TableWrapper,
  Footnote,
  FootnoteRef,
  ImageWithCaption,
  // Enhanced HTML elements
  h1: (props: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h1 className="text-3xl font-bold text-primary mb-4 mt-8 first:mt-0" {...props} />
  ),
  h2: (props: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h2 className="text-2xl font-semibold text-primary mb-3 mt-6" {...props} />
  ),
  h3: (props: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h3 className="text-xl font-semibold text-primary mb-2 mt-6" {...props} />
  ),
  p: (props: React.HTMLAttributes<HTMLParagraphElement>) => (
    <p className="text-primary leading-relaxed mb-4" {...props} />
  ),
  blockquote: (props: React.QuoteHTMLAttributes<HTMLQuoteElement>) => (
    <blockquote className="border-r-4 border-accent pl-4 pr-4 py-2 my-4 bg-accent-light/50 italic text-secondary" {...props} />
  ),
  ul: (props: React.HTMLAttributes<HTMLUListElement>) => (
    <ul className="list-disc list-inside space-y-2 mb-4 ml-4" {...props} />
  ),
  ol: (props: React.HTMLAttributes<HTMLOListElement>) => (
    <ol className="list-decimal list-inside space-y-2 mb-4 ml-4" {...props} />
  ),
  li: (props: React.HTMLAttributes<HTMLLIElement>) => (
    <li className="text-primary leading-relaxed" {...props} />
  ),
  table: (props: React.TableHTMLAttributes<HTMLTableElement>) => (
    <TableWrapper>
      <table className="w-full border-collapse" {...props} />
    </TableWrapper>
  ),
  th: (props: React.ThHTMLAttributes<HTMLTableCellElement>) => (
    <th className="border border-divider px-4 py-2 bg-surface-hover font-semibold text-primary text-right" {...props} />
  ),
  td: (props: React.TdHTMLAttributes<HTMLTableCellElement>) => (
    <td className="border border-divider px-4 py-2 text-primary text-right" {...props} />
  ),
  img: (props: React.ImgHTMLAttributes<HTMLImageElement>) => (
    <ImageWithCaption
      src={props.src as string}
      alt={props.alt || ""}
      width={typeof props.width === "number" ? props.width : undefined}
      height={typeof props.height === "number" ? props.height : undefined}
    />
  ),
  a: (props: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a className="text-accent hover:underline transition-fast" {...props} />
  ),
  code: (props: React.HTMLAttributes<HTMLElement>) => (
    <code className="font-mono text-sm bg-surface-hover px-1.5 py-0.5 rounded text-accent" {...props} />
  ),
  pre: (props: React.HTMLAttributes<HTMLPreElement>) => (
    <pre className="bg-surface-hover border border-divider rounded-lg p-4 overflow-x-auto my-4" {...props} />
  ),
  hr: (props: React.HTMLAttributes<HTMLHRElement>) => (
    <hr className="border-divider my-8" {...props} />
  ),
};