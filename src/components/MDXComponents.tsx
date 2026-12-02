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
    <h1 className="text-2xl sm:text-3xl font-bold text-primary mb-4 mt-8 first:mt-0 leading-snug" {...props} />
  ),
  h2: (props: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h2 className="text-xl sm:text-2xl font-bold text-primary mb-3.5 mt-8 first:mt-0 leading-snug" {...props} />
  ),
  h3: (props: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h3 className="text-lg sm:text-xl font-semibold text-primary mb-3 mt-6 first:mt-0 leading-snug" {...props} />
  ),
  h4: (props: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h4 className="text-base sm:text-lg font-semibold text-primary mb-2.5 mt-5 first:mt-0 leading-snug" {...props} />
  ),
  p: (props: React.HTMLAttributes<HTMLParagraphElement>) => (
    <p className="text-primary mb-4 sm:mb-5 last:mb-0" {...props} />
  ),
  blockquote: (props: React.QuoteHTMLAttributes<HTMLQuoteElement>) => (
    <blockquote
      className="border-r-4 border-accent pr-4 pl-4 py-3 my-6 rounded-e-xl bg-accent-light/45 text-secondary italic"
      {...props}
    />
  ),
  ul: (props: React.HTMLAttributes<HTMLUListElement>) => (
    <ul className="list-disc list-outside space-y-2 mb-5 ps-6" {...props} />
  ),
  ol: (props: React.HTMLAttributes<HTMLOListElement>) => (
    <ol className="list-decimal list-outside space-y-2 mb-5 ps-6" {...props} />
  ),
  li: (props: React.HTMLAttributes<HTMLLIElement>) => (
    <li className="text-primary leading-relaxed" {...props} />
  ),
  table: (props: React.TableHTMLAttributes<HTMLTableElement>) => (
    <TableWrapper>
      <table className="w-full border-collapse text-sm sm:text-base" {...props} />
    </TableWrapper>
  ),
  th: (props: React.ThHTMLAttributes<HTMLTableCellElement>) => (
    <th className="border-b border-divider px-4 py-2.5 bg-surface-hover font-semibold text-primary text-right whitespace-nowrap" {...props} />
  ),
  td: (props: React.TdHTMLAttributes<HTMLTableCellElement>) => (
    <td className="border-t border-divider/70 px-4 py-2.5 text-primary text-right align-top" {...props} />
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
    <a className="text-accent hover:text-accent-hover underline underline-offset-4 transition-fast" {...props} />
  ),
  code: (props: React.HTMLAttributes<HTMLElement>) => (
    <code dir="ltr" className="font-mono text-[0.875em] bg-surface-hover border border-divider/60 px-1.5 py-0.5 rounded-md text-accent inline-block" {...props} />
  ),
  pre: (props: React.HTMLAttributes<HTMLPreElement>) => (
    <pre dir="ltr" className="bg-surface-hover border border-divider rounded-xl p-4 overflow-x-auto my-6 text-left text-sm leading-relaxed" {...props} />
  ),
  hr: (props: React.HTMLAttributes<HTMLHRElement>) => (
    <hr className="border-divider my-8" {...props} />
  ),
};
