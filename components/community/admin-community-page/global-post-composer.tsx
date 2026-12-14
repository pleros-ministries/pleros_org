"use client";

import { useRef, useState } from "react";

import type { PostImage } from "@/lib/db/queries/community-posts";
import { useUploadThing } from "@/lib/upload/uploadthing-client";

import { MAX_POST_IMAGES } from "./helpers";

export type GlobalPostInput = {
  title: string;
  body: string;
  alsoTelegram: boolean;
  images: PostImage[];
};

function usePostImages() {
  const [images, setImages] = useState<PostImage[]>([]);
  const { startUpload, isUploading } = useUploadThing("communityImage", {
    onClientUploadComplete: (results) => {
      const next = results.map((r) => ({
        url: (r as { ufsUrl?: string; url: string }).ufsUrl ?? r.url,
        key: r.key,
      }));
      setImages((current) => [...current, ...next].slice(0, MAX_POST_IMAGES));
    },
  });
  return { images, setImages, startUpload, isUploading };
}

export function GlobalPostComposer({
  disabled,
  onPublish,
}: {
  disabled: boolean;
  onPublish: (input: GlobalPostInput) => void;
}) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [alsoTelegram, setAlsoTelegram] = useState(false);
  const { images, setImages, startUpload, isUploading } = usePostImages();
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <form
      className="grid gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!body.trim()) return;
        onPublish({ title, body, alsoTelegram, images });
        setTitle("");
        setBody("");
        setAlsoTelegram(false);
        setImages([]);
      }}
    >
      <input
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder="Title (optional)"
        aria-label="Title"
        className="h-9 rounded-sm border border-zinc-200 px-2 text-sm"
      />
      <textarea
        value={body}
        onChange={(event) => setBody(event.target.value)}
        placeholder="Write an update for every enrolled learner…"
        aria-label="Update"
        rows={3}
        className="rounded-sm border border-zinc-200 p-2 text-sm"
      />
      <ImagePreviews
        images={images}
        onRemove={(key) => setImages((c) => c.filter((x) => x.key !== key))}
      />
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(event) => {
          const list = event.target.files;
          if (list && list.length > 0) {
            void startUpload(
              Array.from(list).slice(0, MAX_POST_IMAGES - images.length),
            );
          }
          event.target.value = "";
        }}
      />
      <label className="flex items-center gap-2 text-xs text-zinc-600">
        <input
          type="checkbox"
          checked={alsoTelegram}
          onChange={(event) => setAlsoTelegram(event.target.checked)}
        />
        Also post to the SOGP Telegram channel
      </label>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={isUploading || images.length >= MAX_POST_IMAGES}
          onClick={() => fileRef.current?.click()}
          className="inline-flex h-8 items-center rounded-sm border border-zinc-200 px-2.5 text-xs font-medium text-zinc-600 disabled:opacity-50"
        >
          {isUploading ? "Uploading…" : "Add photo"}
        </button>
        <button
          type="submit"
          disabled={disabled || isUploading || !body.trim()}
          className="inline-flex h-8 w-fit items-center rounded-sm bg-[var(--color-brand-blue)] px-3 text-xs font-semibold text-white disabled:opacity-50"
        >
          Publish
        </button>
      </div>
    </form>
  );
}

function ImagePreviews({
  images,
  onRemove,
}: {
  images: PostImage[];
  onRemove: (key: string) => void;
}) {
  if (images.length === 0) return null;
  return (
    <div className="grid grid-cols-4 gap-1.5">
      {images.map((img) => (
        <div key={img.key} className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={img.url}
            alt=""
            className="h-16 w-full rounded-sm object-cover"
          />
          <button
            type="button"
            onClick={() => onRemove(img.key)}
            className="absolute -right-1.5 -top-1.5 inline-flex size-5 items-center justify-center rounded-full bg-zinc-900 text-xs text-white"
            aria-label="Remove image"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
