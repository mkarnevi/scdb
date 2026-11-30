/** Helpers for searching segment transcripts.
 *
 * Transcripts keep their line breaks (Whisper splits lines mid-sentence), so
 * search treats any run of whitespace as a single space on both sides. */

export interface TranscriptMatch {
  before: string;
  match: string;
  after: string;
}

export function collapseWhitespace(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/** Pattern for a Postgres ILIKE "contains" search, with LIKE wildcards in the
 * search text escaped so "100%" or "a_b" match literally. */
export function likeContainsPattern(search: string): string {
  const escaped = collapseWhitespace(search).replace(/[\\%_]/g, "\\$&");
  return `%${escaped}%`;
}

/** The first match of `search` in `transcript`, with up to `radius`
 * characters either side, cut at word boundaries. Null when there's no match. */
export function transcriptSnippet(
  transcript: string,
  search: string,
  radius = 60,
): TranscriptMatch | null {
  const text = collapseWhitespace(transcript);
  const needle = collapseWhitespace(search);
  if (!needle) return null;

  const index = text.toLowerCase().indexOf(needle.toLowerCase());
  if (index < 0) return null;

  const end = index + needle.length;
  let start = Math.max(0, index - radius);
  let stop = Math.min(text.length, end + radius);

  // Avoid starting or ending halfway through a word
  if (start > 0 && text[start - 1] !== " ") {
    const space = text.indexOf(" ", start);
    if (space >= 0 && space < index) start = space + 1;
  }
  if (stop < text.length) {
    const space = text.lastIndexOf(" ", stop);
    if (space >= end) stop = space;
  }

  return {
    before: (start > 0 ? "…" : "") + text.slice(start, index),
    match: text.slice(index, end),
    after: text.slice(end, stop) + (stop < text.length ? "…" : ""),
  };
}
