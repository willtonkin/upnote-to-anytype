import path from 'node:path';

import type { ParsedAttachment, ParsedNote, SanitizeResult, SanitizedAttachment, SanitizedNote } from '../types.js';
import { normalizeLookupKey, sanitizeSegment, slugify, stripHtml } from '../utils/strings.js';

const ensureFolderSegments = (segments: string[]): string[] => {
  if (segments.length > 0) {
    return segments.map((segment) => sanitizeSegment(segment) || 'untitled');
  }

  return ['inbox'];
};

const uniqueSlug = (slug: string, register: Map<string, number>): string => {
  const count = register.get(slug) ?? 0;
  register.set(slug, count + 1);
  if (count === 0) {
    return slug;
  }

  return `${slug}#${count + 1}`;
};

const sanitizeAttachments = (
  noteSlug: string,
  attachments: ParsedAttachment[]
): SanitizedAttachment[] => {
  const register = new Map<string, number>();

  return attachments.map((attachment) => {
    const ext = path.extname(attachment.originalName ?? '').toLowerCase();
    const baseName = slugify(path.basename(attachment.originalName ?? '', ext) || 'attachment');
    const key = `${noteSlug}-${baseName}`;
    const existing = register.get(key) ?? 0;
    register.set(key, existing + 1);
    const suffix = existing > 0 ? `-${existing + 1}` : '';
    const filename = `${key}${suffix}${ext}`;

    return {
      ...attachment,
      filename
    };
  });
};

const buildLookup = (notes: SanitizedNote[]): Map<string, string> => {
  const rawEntries = new Map<string, Set<string>>();

  const register = (key: string, slug: string): void => {
    if (!key) {
      return;
    }

    const current = rawEntries.get(key) ?? new Set<string>();
    current.add(slug);
    rawEntries.set(key, current);
  };

  for (const note of notes) {
    const slugKey = normalizeLookupKey(note.slug);
    register(slugKey, note.slug);
    register(normalizeLookupKey(note.id), note.slug);
    register(normalizeLookupKey(note.title), note.slug);
  }

  const lookup = new Map<string, string>();
  for (const [key, values] of rawEntries) {
    if (values.size === 1) {
      const [value] = values;
      if (value) {
        lookup.set(key, value);
      }
    }
  }

  return lookup;
};

const rewriteWikiLinks = (content: string, lookup: Map<string, string>): string => {
  return content.replace(/\[\[([^\]]+)\]\]/g, (match, value: string) => {
    const resolved = lookup.get(normalizeLookupKey(value));
    return resolved ? `[[${resolved}]]` : match;
  });
};

const rewriteMarkdownLinks = (content: string, lookup: Map<string, string>): string => {
  return content.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (match, label: string, target: string) => {
    if (/^[a-z]+:\/\//i.test(target)) {
      return match;
    }

    const decodedTarget = decodeURIComponent(target).replace(/\.md$/i, '');
    const resolved = lookup.get(normalizeLookupKey(decodedTarget));

    return resolved ? `[${label}](${resolved}.md)` : match;
  });
};

const rewriteLinks = (content: string, lookup: Map<string, string>): string => {
  return rewriteMarkdownLinks(rewriteWikiLinks(content, lookup), lookup);
};

export const sanitizeNotes = (notes: ParsedNote[]): SanitizeResult => {
  const slugRegister = new Map<string, number>();

  const sanitized: SanitizedNote[] = notes.map((note) => {
    const baseSlug = slugify(note.title || note.id || 'note');
    const slug = uniqueSlug(baseSlug, slugRegister);
    const cleanedContent = stripHtml(note.content);
    const sanitizedAttachments = sanitizeAttachments(slug, note.attachments);
    const folder = ensureFolderSegments(note.folder);

    return {
      ...note,
      slug,
      content: cleanedContent,
      attachments: sanitizedAttachments,
      pathSegments: folder
    };
  });

  const lookup = buildLookup(sanitized);
  const rewritten = sanitized.map((note) => ({
    ...note,
    content: rewriteLinks(note.content, lookup)
  }));

  return { notes: rewritten, lookup };
};
