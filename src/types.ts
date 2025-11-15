export interface RawAttachment {
  name: string;
  mimeType?: string;
  /** Base64 encoded payload */
  data: string;
}

export interface RawNote {
  id: string;
  title: string;
  content: string;
  tags?: string[];
  folder?: string[];
  attachments?: RawAttachment[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ParsedAttachment {
  originalName: string;
  mimeType?: string;
  data: Buffer;
}

export interface ParsedNote {
  id: string;
  title: string;
  content: string;
  tags: string[];
  folder: string[];
  attachments: ParsedAttachment[];
  createdAt?: Date;
  updatedAt?: Date;
}

export interface SanitizedAttachment extends ParsedAttachment {
  filename: string;
}

export interface SanitizedNote extends Omit<ParsedNote, 'attachments'> {
  slug: string;
  pathSegments: string[];
  attachments: SanitizedAttachment[];
}

export interface SanitizeResult {
  notes: SanitizedNote[];
  lookup: Map<string, string>;
}

export interface CliOptions {
  input: string;
  target: string;
  destination: string;
  overwrite: boolean;
  dryRun: boolean;
  verbose: boolean;
}

export interface ExportStats {
  notes: number;
  attachments: number;
  destination: string;
}
