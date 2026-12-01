/**
 * Editorial guides written by SettleMate. Every fact that comes from an official
 * source is listed under `sources`, and each source URL was opened and checked on
 * `checkedOn`. Guides never contain legal advice; they point people to the
 * official page that decides their case.
 */
export const GUIDE_CATEGORIES = ["immigration", "government", "jobs", "housing", "healthcare", "banking", "business", "language", "everyday"] as const;
export type GuideCategory = (typeof GUIDE_CATEGORIES)[number];

export type GuideSource = {
  name: string;
  publisher: string;
  url: string;
  /** Date (YYYY-MM-DD) the link was last opened and its content checked. */
  checkedOn: string;
};

export type GuideSection = {
  heading: string;
  body?: string[];
  steps?: string[];
  bullets?: string[];
  /** A short highlighted note, e.g. a deadline or a common mistake. */
  note?: string;
};

export type Guide = {
  slug: string;
  category: GuideCategory;
  title: string;
  summary: string;
  /** Date (YYYY-MM-DD) the whole guide was last reviewed. */
  reviewedOn: string;
  readMinutes: number;
  sections: GuideSection[];
  sources: GuideSource[];
  /** Slugs of related guides. */
  related?: string[];
};
