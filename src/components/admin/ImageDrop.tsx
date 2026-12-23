"use client";

import { ImagePlus, X } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { uploadImage } from "@/lib/upload-image";

/** Picture field: click or drag a photo in, see it, remove it. */
export function ImageDrop({ src, name, onChange }: { src: string; name: string; onChange: (url: string) => void }) {
  const [state, setState] = useState<"idle" | "over" | "uploading">("idle");
  const [error, setError] = useState("");

  const upload = async (file: File | undefined) => {
    if (!file || state === "uploading") return;
    setError("");
    setState("uploading");
    const result = await uploadImage(file, name);
    setState("idle");
    if ("error" in result) setError(result.error);
    else onChange(result.url);
  };

  return (
    <div>
      {src ? (
        <div className="relative aspect-[16/10] overflow-hidden rounded-lg bg-paper-deep">
          <Image src={src} alt="" fill sizes="20rem" unoptimized className="object-contain" />
          <button
            type="button"
            onClick={() => onChange("")}
            title="படத்தை நீக்கு"
            className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-night/80 text-on-night"
          >
            <X className="size-4" aria-hidden />
            <span className="sr-only">படத்தை நீக்கு</span>
          </button>
        </div>
      ) : (
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setState((s) => (s === "uploading" ? s : "over"));
          }}
          onDragLeave={() => setState((s) => (s === "over" ? "idle" : s))}
          onDrop={(e) => {
            e.preventDefault();
            setState((s) => (s === "over" ? "idle" : s));
            upload(e.dataTransfer.files[0]);
          }}
          className={`flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed px-4 py-6 text-center text-sm text-ink-soft focus-within:border-ink hover:border-ink ${
            state === "over" ? "border-tea bg-tea-light" : "border-rule"
          }`}
        >
          <ImagePlus className="size-6" aria-hidden />
          {state === "uploading" ? "பதிவேற்றுகிறது…" : "படத்தை இங்கே இழுத்து விடுங்கள் அல்லது தேர்ந்தெடுங்கள்"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            className="sr-only"
            onChange={(e) => {
              upload(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
      )}
      {error && <p role="alert" className="mt-1.5 text-sm font-semibold text-opinion">{error}</p>}
    </div>
  );
}
