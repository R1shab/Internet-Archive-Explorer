/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ArchiveItem {
  identifier: string;
  title: string;
  creator?: string;
  mediatype: string;
  year?: string | number;
  downloads?: number;
  description?: string;
  subject?: string[] | string;
}

export interface SearchResponse {
  responseHeader: {
    status: number;
    QTime: number;
    params: {
      q: string;
      fl: string;
      rows: string;
      start: number;
    };
  };
  response: {
    numFound: number;
    start: number;
    docs: ArchiveItem[];
  };
}

export interface ArchiveFile {
  name: string;
  source: string;
  format: string;
  original?: string;
  mtime?: string;
  size?: string | number;
  title?: string;
}

export interface MetadataResponse {
  created?: number;
  d1?: string;
  d2?: string;
  dir?: string;
  files: ArchiveFile[];
  metadata: {
    identifier: string;
    title?: string;
    creator?: string;
    mediatype?: string;
    description?: string;
    date?: string;
    publisher?: string;
    subject?: string | string[];
    [key: string]: any;
  };
  server?: string;
}

export interface WaybackSnapshot {
  timestamp: string;
  original: string;
  mimetype?: string;
  statuscode?: string;
  digest?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  timestamp: Date;
}
