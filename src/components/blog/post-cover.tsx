"use client"

import { useRef } from "react"
import Image from "next/image"
import { COLUMN_SIZES } from "@/lib/media"
import { useGlyphReveal } from "@/lib/use-glyph-reveal"
import { cn } from "@/lib/utils"

/**
 * Okładka wpisu — ten sam przebieg co wideo startu (`HeroVideo`, wspólny `useGlyphReveal`),
 * tylko pod drukiem jest obraz zamiast klipu: ostatnia w „harmonijce”, czarny druk wjeżdża z dołu
 * (`enter-media`), składa się ze znaków sygnetu z tonów okładki, stoi chwilę
 * i odsłania ją frontem (`glyph-reveal.ts`).
 *
 * LCP jak na starcie: okładka maluje się od pierwszej klatki pod zasłoną w kolorze tła
 * (`data-post-cover` — zasłanianie się do LCP nie liczy), a ruch niesie canvas nad nią.
 * Bez JS (`<noscript>`) i przy „ogranicz ruch” od razu okładka.
 */
export function PostCover({ src, width, height }: { src: string; width: number; height: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const still = useRef<HTMLImageElement>(null)
  const shown = useGlyphReveal(canvas, still)

  return (
    <div className="relative aspect-video overflow-hidden rounded-2xl">
      <Image
        ref={still}
        src={src}
        alt=""
        width={width}
        height={height}
        sizes={COLUMN_SIZES}
        preload
        fetchPriority="high"
        // Narożniki o 2 px obszerniejsze niż kadr — jak plakat startu: łuk kadru przykrywa
        // sama zasłona, a okładka nie prześwituje cienkim łukiem przed wejściem druku.
        className="absolute inset-0 size-full rounded-[calc(var(--radius-2xl)+2px)] bg-muted object-cover"
      />
      {/* Zasłona w kolorze tła: kadr jest „niczym”, dopóki nie wjedzie druk. */}
      <div
        aria-hidden="true"
        data-post-cover=""
        className={cn(
          "absolute inset-0 bg-background motion-reduce:hidden",
          shown !== "cover" && "hidden"
        )}
      />
      <noscript>
        <style>{"[data-post-cover]{display:none}"}</style>
      </noscript>
      {/* Czarny druk wjeżdża z dołu i rośnie do pełnego kadru — ostatni w „harmonijce”. */}
      <canvas
        ref={canvas}
        aria-hidden="true"
        className={cn(
          "absolute inset-0 size-full motion-safe:animate-enter-media motion-safe:[animation-delay:var(--enter-media)]",
          shown === "done" && "hidden"
        )}
      />
    </div>
  )
}
