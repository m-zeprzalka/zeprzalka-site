"use client"

import { useRef } from "react"
import Image from "next/image"
import { useGlyphReveal } from "@/lib/use-glyph-reveal"
import { cn } from "@/lib/utils"

/**
 * Silnik wideo startu na plakacie, bez wideo — ten sam `useGlyphReveal` co start i okładka
 * wpisu: składanie ze znaków, druk i front. Rusza, gdy kadr jest w połowie widoczny;
 * „ogranicz ruch” — od razu plakat.
 */
export function GlyphRevealExample() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const poster = useRef<HTMLImageElement>(null)
  const shown = useGlyphReveal(canvas, poster, { whenVisible: true })

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-print">
      <Image
        ref={poster}
        src="/hero-poster.webp"
        alt=""
        width={1080}
        height={606}
        sizes="(min-width: 48rem) 40rem, 100vw"
        className="absolute inset-0 size-full object-cover"
      />
      {/* Czarna zasłona pod canvasem: do startu frontu plakatu nie widać, a druk składa się nad nią. */}
      <div className={cn("absolute inset-0 bg-print", shown !== "cover" && "hidden")} />
      <canvas
        ref={canvas}
        aria-hidden="true"
        className={cn("absolute inset-0 size-full", shown === "done" && "hidden")}
      />
    </div>
  )
}
