import { describe, expect, test } from "vitest";
import { SketchUpdateInputSchema } from "../shared/schemas/sketch";
import {
  collapseWhitespace,
  likeContainsPattern,
  transcriptSnippet,
} from "../shared/transcript";

const transcript = `She used to say, Fat Freddy's fat, isn't he? Have you noticed?
He's fat. Fat Freddy.
June and Gary, Phill's team, ladies and gentlemen.`;

describe("collapseWhitespace", () => {
  test("joins lines and trims", () => {
    expect(collapseWhitespace("  a\n\n b\t c ")).toBe("a b c");
  });
});

describe("likeContainsPattern", () => {
  test("wraps in wildcards and collapses whitespace", () => {
    expect(likeContainsPattern(" noticed?\n He's ")).toBe("%noticed? He's%");
  });

  test("escapes LIKE wildcards and backslashes", () => {
    expect(likeContainsPattern("100%_a\\b")).toBe("%100\\%\\_a\\\\b%");
  });
});

describe("transcriptSnippet", () => {
  test("matches across a line break, case-insensitively", () => {
    const m = transcriptSnippet(transcript, "noticed? he's FAT");
    expect(m?.match).toBe("noticed? He's fat");
  });

  test("returns null without a match or with an empty search", () => {
    expect(transcriptSnippet(transcript, "Buzzcocks")).toBeNull();
    expect(transcriptSnippet(transcript, "  ")).toBeNull();
  });

  test("cuts context at word boundaries with ellipses", () => {
    const m = transcriptSnippet(transcript, "Phill's team", 15);
    expect(m).toEqual({
      before: "…June and Gary, ",
      match: "Phill's team",
      after: ", ladies and…",
    });
  });

  test("no ellipses when the context reaches both ends", () => {
    const m = transcriptSnippet("Hello there", "there");
    expect(m).toEqual({ before: "Hello ", match: "there", after: "" });
  });
});

describe("transcript in the API schema", () => {
  test("accepts text and null", () => {
    expect(
      SketchUpdateInputSchema.parse({ transcript: "Line one\nLine two" })
        .transcript,
    ).toBe("Line one\nLine two");
    expect(SketchUpdateInputSchema.parse({ transcript: null }).transcript).toBe(
      null,
    );
  });
});
