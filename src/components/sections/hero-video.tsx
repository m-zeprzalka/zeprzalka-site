"use client"

import { useRef, useState } from "react"
import Image from "next/image"
import { PauseIcon, PlayIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { COLUMN_SIZES } from "@/lib/media"
import { useGlyphReveal } from "@/lib/use-glyph-reveal"
import { playInView } from "@/lib/video"
import { cn } from "@/lib/utils"

/**
 * Plakat (pierwsza klatka klipu) — LCP strony; `next/image` podaje go w rozmiarze kadru
 * (AVIF/WebP). Dokładnie 16:9 jak kadr: przy innych proporcjach `object-cover` przycina go
 * o ułamek piksela, a wtedy pierwsza klatka wideo (pełny kadr) wypierała plakat jako LCP
 * o 0,6 s później. Plik osobny od `hero-poster.webp` (1080×606, przykłady katalogu).
 */
const POSTER = { src: "/hero-poster-16x9.webp", width: 1072, height: 603 } as const

/**
 * Duże wideo startu — ostatnie w „harmonijce”: czarny druk wjeżdża z dołu, składa
 * się ze znaków sygnetu, stoi chwilę i odsłania się frontem w wideo (`useGlyphReveal`,
 * ten sam przebieg co okładka wpisu).
 *
 * Ruch niesie sam canvas, a plakat stoi nieruchomo pod zasłoną w kolorze tła
 * (`data-hero-cover`) od pierwszego malowania: przeglądarka liczy LCP od tej chwili
 * (zasłanianie się nie liczy), a pierwsza klatka wideo ma ten sam rozmiar, więc nie
 * wypiera plakatu. Kadr z `opacity` w animacji wejścia dawał LCP ok. 2,5 s zamiast 0,2 s.
 * Bez JS (`<noscript>`) i przy „ogranicz ruch” od razu plakat. Zapętlony ruch ma
 * przycisk pauzy (WCAG 2.2.2) i gra tylko w kadrze. Plakat to obraz pod wideo
 * (`next/image` z `preload` i wysokim priorytetem, w rozmiarze kadru), bo atrybut
 * `poster` nie zna `srcset`.
 */
export function HeroVideo({ labels }: { labels: { play: string; pause: string } }) {
  const video = useRef<HTMLVideoElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const still = useRef<HTMLImageElement>(null)
  const [playing, setPlaying] = useState(false)
  /** Wideo pokazało klatkę — plakat pod nim chowamy (patrz `scale-[1.002]` niżej). */
  const [framed, setFramed] = useState(false)
  /** Pauza z przycisku — powrót w kadr nie wznawia wtedy klipu. */
  const pausedByUser = useRef(false)
  // Wideo rusza pod drukiem razem z frontem — odsłania się już w ruchu.
  const shown = useGlyphReveal(canvas, still, {
    onFront: () => {
      const player = video.current
      if (!player) return
      player.play().catch(() => {})
      const stopWatching = playInView(player, () => pausedByUser.current)
      // Odmontowanie albo włączone „ogranicz ruch” w trakcie wizyty: od razu plakat, bez pętli.
      return () => {
        stopWatching()
        player.pause()
      }
    },
  })

  const toggle = () => {
    const player = video.current
    if (!player) return
    pausedByUser.current = !player.paused
    if (player.paused) player.play().catch(() => {})
    else player.pause()
  }

  return (
    <div className="relative mt-12 aspect-video overflow-hidden rounded-2xl">
      <Image
        ref={still}
        src={POSTER.src}
        alt=""
        width={POSTER.width}
        height={POSTER.height}
        sizes={COLUMN_SIZES}
        preload
        fetchPriority="high"
        // Narożniki o 2 px obszerniejsze niż kadr: antyaliasowany łuk kadru przykrywa wtedy
        // sama zasłona, a plakat nie prześwituje cienkim łukiem przed wejściem druku.
        className={cn(
          "absolute inset-0 size-full rounded-[calc(var(--radius-2xl)+2px)] object-cover",
          framed && "invisible"
        )}
      />
      {/* Zasłona w kolorze tła: kadr jest „niczym”, dopóki nie wjedzie druk — plakat pod nią
          maluje się od razu (LCP). Tuż nad plakatem, pod wideo i canvasem (warstwami
          kompozytora): plakat i zasłona przycina wtedy ta sama zaokrąglona krawędź, więc plakat
          nie prześwituje obrysem kadru. „Ogranicz ruch” — plakat od pierwszego malowania, bez JS. */}
      <div
        aria-hidden="true"
        data-hero-cover=""
        className={cn(
          "absolute inset-0 bg-background motion-reduce:hidden",
          shown !== "cover" && "hidden"
        )}
      />
      {/* Bez `poster`: pod spodem stoi obraz w rozmiarze kadru; pierwsza klatka klipu go zakrywa. */}
      <video
        ref={video}
        data-hero-video=""
        muted
        loop
        playsInline
        preload="none"
        aria-hidden="true"
        onPlay={() => setPlaying(true)}
        onPlaying={() => setFramed(true)}
        onPause={() => setPlaying(false)}
        // `scale-[1.002]`: wideo w transformacji nie jest dla Chrome kandydatem LCP — inaczej
        // pierwsza klatka wypierała plakat i przesuwała LCP na ok. 3 s. Powiększenie, nie
        // pomniejszenie: nadmiar (0,7 px) przycina ramka. Kompozytor dociąga warstwę wideo do
        // pikseli urządzenia, więc przy ułamkowym DPR (2,625 — telefony) i tak zostawał rząd
        // plakatu przy krawędzi — stąd plakat niewidoczny, gdy wideo gra (`framed`).
        className="relative size-full scale-[1.002] object-cover"
      >
        <source src="/hero_web.webm" type="video/webm" />
        <source src="/hero_web.mp4" type="video/mp4" />
      </video>

      <noscript>
        {/* Bez JS: sam plakat — Chrome pokazałby nad nim pusty odtwarzacz z kontrolkami. */}
        <style>{"[data-hero-cover],[data-hero-video]{display:none}"}</style>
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

      <Button
        variant="media"
        size="icon"
        onClick={toggle}
        // Przed odsłonięciem przycisk jest niewidoczny — i poza kolejnością Tab.
        inert={shown !== "done"}
        aria-label={playing ? labels.pause : labels.play}
        className={cn(
          "absolute right-3 bottom-3 transition-opacity",
          shown !== "done" && "pointer-events-none opacity-0"
        )}
      >
        {playing ? <PauseIcon /> : <PlayIcon />}
      </Button>
    </div>
  )
}
