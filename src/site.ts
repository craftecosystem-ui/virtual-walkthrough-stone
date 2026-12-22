/**
 * Which museum this build is. The hand block printing museum, the clay pavilion and the carved mountain are three apps built to share one
 * Postgres database and one S3 bucket; every per-site row carries `site = SITE.id`, so each app sees only its own
 * exhibitions, makers, media, prints, comments, analytics and errors. Users, sessions and the access list are shared,
 * so staff keep one login and one role across all of them. Keep this file's shape identical in every repo.
 */
export const SITE = {
  /** Database discriminator. Rows written before sites existed belong to 'hand-block'. */
  id: 'stone',
  /** The exhibition this site creates and opens at /gallery when nothing else is default. Ids are global. */
  defaultExhibitionId: 'stone-mountain',
  defaultExhibitionTitle: 'The Carved Mountain',
  defaultExhibitionSubtitle: 'A palace cut from one stone',
  /** Supabase Realtime presence room; must match ^[a-z0-9][a-z0-9-]{0,63}$ and differ between the sites. */
  liveRoom: 'stone-mountain',
  /** Prefix for meta keys this site owns ('' keeps the keys written before sites existed). */
  metaPrefix: 'stone:',
  name: 'The Carved Mountain, a museum of stone',
  shortName: 'The Carved Mountain',
  /** File-name stem for downloads (photos, exports). */
  fileStem: 'carved-mountain',
} as const

export type SiteId = 'hand-block' | 'clay' | 'stone'
