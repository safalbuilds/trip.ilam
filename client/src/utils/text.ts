export const cleanText = (value: string) => value.trim().replace(/\s+/g, " ");

export const titleCase = (value: string) =>
  cleanText(value).toLowerCase().replace(/\b\w/g, (ch) => ch.toUpperCase());

export const cleanTags = (tags: string[]) => [
  ...new Set(tags.map((t) => t.trim().toLowerCase()).filter(Boolean)),
];