"use client"

import { useEffect, useId, useRef, useState } from "react"
import Image from "next/image"
import { COLUMN_SIZES, youtubeThumbnail } from "@/lib/media"

/** Identyfikator filmu YouTube: 11 znaków z ograniczonego alfabetu. */
const YT_ID = /^[A-Za-z0-9_-]{11}$/

/**
 * Film z YouTube jako „fasada”: wygląda jak osadzony odtwarzacz (miniatura filmu
 * i czerwony przycisk), ale do kliknięcia nic nie ładuje się od Google — miniatura
 * jest u nas (`youtubeThumbnail`), bez ciasteczek i ok. 1 MB skryptów odtwarzacza.
 * Po kliknięciu ramka z youtube-nocookie.com, od razu z odtwarzaniem; fokus przechodzi na nią.
 */
export function YouTubeEmbed({
  id,
  title,
  playLabel,
}: {
  id: string
  title: string
  playLabel: string
}) {
  const [active, setActive] = useState(false)
  const frame = useRef<HTMLIFrameElement>(null)
  const titleId = useId()

  useEffect(() => {
    if (active) frame.current?.focus()
  }, [active])

  if (!YT_ID.test(id)) return null

  return (
    <figure>
      <div className="relative aspect-video overflow-hidden rounded-2xl bg-black">
        {active ? (
          <iframe
            ref={frame}
            src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`}
            title={title}
            allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="absolute inset-0 size-full"
          />
        ) : (
          <button
            type="button"
            onClick={() => setActive(true)}
            aria-label={playLabel}
            aria-describedby={titleId}
            className="group absolute inset-0 grid cursor-pointer place-items-center outline-none"
          >
            <Image
              src={youtubeThumbnail(id)}
              alt=""
              fill
              sizes={COLUMN_SIZES}
              className="object-cover"
            />
            {/* Przycisk YouTube'a: czerwony prostokąt z zaokrągleniem i biały trójkąt. */}
            <svg
              viewBox="0 0 68 48"
              aria-hidden="true"
              className="relative w-17 drop-shadow-md transition-transform duration-200 group-hover:scale-105"
            >
              <path
                d="M66.52 7.74c-.78-2.93-2.49-5.41-5.42-6.19C55.79.13 34 0 34 0S12.21.13 6.9 1.55c-2.93.78-4.63 3.26-5.42 6.19C.06 13.05 0 24 0 24s.06 10.95 1.48 16.26c.78 2.93 2.49 5.41 5.42 6.19C12.21 47.87 34 48 34 48s21.79-.13 27.1-1.55c2.93-.78 4.64-3.26 5.42-6.19C67.94 34.95 68 24 68 24s-.06-10.95-1.48-16.26z"
                fill="#ff0033"
              />
              <path d="M45 24 27 14v20" fill="#fff" />
            </svg>
            {/* Obrys fokusu nad miniaturą (cień `inset` samego przycisku przykryłby obraz). */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-2xl ring-ring ring-inset group-focus-visible:ring-[3px]"
            />
          </button>
        )}
      </div>
      <figcaption id={titleId} className="mt-2.5 text-sm text-muted-foreground">
        {title}
      </figcaption>
    </figure>
  )
}
