export const PACKAGE_TAGS = [
  "Trekking",
  "Tea Garden",
  "Wildlife",
  "Cultural",
  "Adventure",
  "Hiking",
  "Homestay",
  "Family",
] as const;

export type PackageTagOption = (typeof PACKAGE_TAGS)[number];

export const DURATION_FILTERS = ["Half day", "Full day", "Multi-day"] as const;
export type DurationFilter = (typeof DURATION_FILTERS)[number];

export const FILTER_TAGS: string[] = [
  "All",
  ...PACKAGE_TAGS,
  ...DURATION_FILTERS,
];