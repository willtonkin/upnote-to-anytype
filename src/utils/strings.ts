const NON_ALPHANUMERIC = /[^a-z0-9]+/gi;
const MULTIPLE_DASHES = /-{2,}/g;

export const slugify = (value: string): string => {
  const normalized = value
    .normalize('NFKD')
    .replace(/['`]/g, '')
    .replace(NON_ALPHANUMERIC, '-');
  return normalized
    .replace(MULTIPLE_DASHES, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase() || 'note';
};

export const sanitizeSegment = (value: string): string => {
  return slugify(value);
};

export const stripHtml = (value: string): string => {
  return value
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .trim();
};

export const normalizeLookupKey = (value: string): string => {
  return slugify(value).replace(/-/g, '');
};
