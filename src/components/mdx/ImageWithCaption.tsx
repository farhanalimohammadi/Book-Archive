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
    <figure className="my-8">
      <div className="relative w-full overflow-hidden rounded-xl bg-white p-3 sm:p-4 border border-divider/80 shadow-xs flex justify-center">
        {width && height ? (
          <Image
            src={src}
            alt={alt}
            width={width}
            height={height}
            className="max-w-full h-auto object-contain"
            sizes="(max-width: 768px) 100vw, (max-width: 1024px) 90vw, 720px"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={alt}
            className="max-w-full h-auto object-contain"
            loading="lazy"
          />
        )}
      </div>
      {caption && (
        <figcaption className="mt-3 text-center text-sm text-secondary font-medium">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
