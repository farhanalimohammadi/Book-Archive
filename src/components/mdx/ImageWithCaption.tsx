"use client";

import Image from "next/image";

interface ImageWithCaptionProps {
  src: string;
  alt: string;
  caption?: string;
  width?: number;
  height?: number;
}

export function ImageWithCaption({ src, alt, caption, width, height }: ImageWithCaptionProps) {
  return (
    <figure className="my-7">
      <div className="relative w-full overflow-hidden rounded-2xl bg-[#FAF8F2] p-3 sm:p-5 border border-divider/80 shadow-xs flex justify-center">
        {width && height ? (
          <Image
            src={src}
            alt={alt}
            width={width}
            height={height}
            className="max-w-full h-auto object-contain rounded-lg"
            sizes="(max-width: 768px) 100vw, (max-width: 1024px) 90vw, 760px"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={alt}
            className="max-w-full h-auto object-contain rounded-lg"
            loading="lazy"
          />
        )}
      </div>
      {caption && (
        <figcaption className="mt-3 text-center text-xs sm:text-sm text-secondary font-medium leading-relaxed">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
