"use client";

import Image from "next/image";
import { useState } from "react";
import { AudioWaveform, User } from "lucide-react";

interface MediaImageProps {
  src: string;
  alt: string;
  sizes: string;
  fallbackLabel: string;
  accent?: string;
  variant: "audio" | "character";
  className?: string;
  loading?: "eager" | "lazy";
}

export function MediaImage({
  src,
  alt,
  sizes,
  fallbackLabel,
  variant,
  className = "",
  loading = "lazy",
}: MediaImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showFallback = !src || failedSrc === src;

  if (showFallback) {
    const initials = fallbackLabel
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("");

    return (
      <div
        className={`flex h-full w-full items-center justify-center bg-zinc-900 text-zinc-400 ${className}`}
        aria-label={alt}
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-300">
          {variant === "audio" ? (
            <AudioWaveform className="h-4 w-4" />
          ) : initials ? (
            <span className="font-mono text-sm font-semibold tracking-tight">
              {initials}
            </span>
          ) : (
            <User className="h-4 w-4" />
          )}
        </div>
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      loading={loading}
      unoptimized={src.endsWith(".svg")}
      onError={() => setFailedSrc(src)}
      className={`object-cover ${className}`}
    />
  );
}
