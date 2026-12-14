"use client";

import type { PostImage } from "@/lib/db/queries/community-posts";

export function ImageGrid({
  images,
  onOpen,
}: {
  images: PostImage[];
  onOpen: (src: string) => void;
}) {
  if (images.length === 0) return null;
  const three = images.length === 3;
  return (
    <div
      className={`grid gap-1 overflow-hidden rounded-xl ${
        images.length === 1
          ? "grid-cols-1"
          : three
            ? "h-96 grid-cols-2 grid-rows-2"
            : "grid-cols-2"
      }`}
    >
      {images.map((img, i) => (
        <button
          key={img.key}
          type="button"
          aria-label={images.length === 1 ? "Open photo" : `Open photo ${i + 1} of ${images.length}`}
          onClick={() => onOpen(img.url)}
          className={`relative block ${three ? "h-full" : ""} ${
            three && i === 0 ? "row-span-2" : ""
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={img.url}
            alt=""
            loading="lazy"
            className={`w-full object-cover ${
              three ? "h-full" : "h-full max-h-[28rem]"
            }`}
          />
        </button>
      ))}
    </div>
  );
}
