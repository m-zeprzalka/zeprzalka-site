/**
 * `sizes` obrazów według siatki: kolumna treści (`--container-column`: 40 / 44 / 48 rem
 * od 1440 i 1680 px) i jej połowa (dwie kolumny galerii i kart). Przeglądarka nie
 * pobiera wtedy wersji szerszej niż kadr.
 */
export const COLUMN_SIZES =
  "(min-width: 105rem) 48rem, (min-width: 90rem) 44rem, (min-width: 48rem) 40rem, calc(100vw - 2.5rem)"

export const HALF_COLUMN_SIZES =
  "(min-width: 105rem) 24rem, (min-width: 90rem) 22rem, (min-width: 40rem) 20rem, 100vw"

/** Okładki wpisów mają proporcje bliskie 16:9 — kadr rezerwuje miejsce bez mierzenia plików. */
export const COVER = { width: 1600, height: 900 } as const

/**
 * Miniatura filmu YouTube leży u nas (WebP 1280×720), nie na i.ytimg.com — do kliknięcia
 * nic nie idzie do Google. Istnienie pliku dla każdego `<YouTubeEmbed>` sprawdza `pnpm check:content`.
 */
export const youtubeThumbnail = (id: string) => `/blog/youtube/${id}.webp`
