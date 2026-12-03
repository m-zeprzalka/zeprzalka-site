import { useEffect, useEffectEvent, useState, type RefObject } from "react"
import { createGlyphReveal, type GlyphReveal } from "@/lib/glyph-reveal"
import { useReducedMotion } from "@/lib/hooks"

/**
 * `cover` — obraz pod zasłoną (canvas wjeżdża i składa znaki nad nią), `front` — front
 * odsłania to, co pod drukiem, `done` — kadr odsłonięty (canvas do ukrycia).
 */
export type GlyphRevealPhase = "cover" | "front" | "done"

/**
 * Przebieg druku ze znaków nad kadrem — jeden dla wideo startu, okładki wpisu i katalogu.
 * Silnik (`createGlyphReveal`) składa druk z tonów `image` na `canvas`; składanie rusza
 * przy ok. 30% animacji wejścia canvasu (`enter-media`; bez animacji — od razu), potem
 * druk i front. Przy „ogranicz ruch” od razu `done`, bez druku.
 *
 * - `onFront` — chwila startu frontu (np. puścić wideo pod drukiem); zwrócona funkcja
 *   sprząta przy odmontowaniu albo po włączeniu „ogranicz ruch” w trakcie wizyty.
 * - `whenVisible` — start dopiero, gdy kadr jest w połowie widoczny (kadr pod zgięciem).
 *
 * Rozmiar kadru z `ResizeObserver` — bez wymuszonego układu tuż po hydratacji.
 */
export function useGlyphReveal(
  canvas: RefObject<HTMLCanvasElement | null>,
  image: RefObject<HTMLImageElement | null>,
  {
    onFront,
    whenVisible = false,
  }: { onFront?: () => (() => void) | void; whenVisible?: boolean } = {}
): GlyphRevealPhase {
  const [phase, setPhase] = useState<GlyphRevealPhase>("cover")
  const reducedMotion = useReducedMotion()
  const startFront = useEffectEvent(() => onFront?.())

  useEffect(() => {
    const surface = canvas.current
    const poster = image.current
    if (!surface || !poster || reducedMotion) return

    let reveal: GlyphReveal | null = null
    let cancelled = false
    let cleanup: (() => void) | undefined
    let unobserve = () => {}

    const visible = new Promise<void>((resolve) => {
      if (!whenVisible) return resolve()
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry?.isIntersecting) return
          observer.disconnect()
          resolve()
        },
        { threshold: 0.5 }
      )
      observer.observe(surface)
      unobserve = () => observer.disconnect()
    })
    // Składanie rusza przy ok. 30% wjazdu druku — znaki pojawiają się, gdy czarny kadr
    // jest już widoczny, a nie w pustym miejscu przed nim.
    const entered = new Promise<void>((resolve) => {
      const [enter] = surface.getAnimations()
      const timing = enter?.effect?.getComputedTiming()
      if (!enter || !timing) return resolve()
      const at = Number(timing.delay ?? 0) + Number(timing.duration ?? 0) * 0.3
      setTimeout(resolve, Math.max(0, at - Number(enter.currentTime ?? 0)))
    })
    const size = new Promise<DOMRectReadOnly>((resolve) => {
      const observer = new ResizeObserver(([entry]) => {
        observer.disconnect()
        if (entry) resolve(entry.contentRect)
      })
      observer.observe(surface)
    })

    Promise.all([poster.decode(), size, visible])
      .then(async ([, rect]) => {
        if (cancelled) return
        reveal = await createGlyphReveal(surface, poster, rect.width, rect.height)
        if (cancelled) return reveal?.stop()
        if (!reveal) return setPhase("done")
        await entered
        if (cancelled || !reveal) return
        reveal.play({
          // Druk jest już w całości kryjący — zasłona schodzi, a front odsłania kadr spod znaków.
          onFront: () => {
            setPhase("front")
            const done = startFront()
            if (typeof done === "function") cleanup = done
          },
          onDone: () => setPhase("done"),
        })
      })
      .catch(() => setPhase("done"))

    return () => {
      cancelled = true
      unobserve()
      reveal?.stop()
      cleanup?.()
    }
  }, [canvas, image, reducedMotion, whenVisible])

  return reducedMotion ? "done" : phase
}
