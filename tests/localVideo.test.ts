import { describe, expect, test } from "vitest";
import { frameSourceUrl } from "../shared/localVideo";

const origin = "https://box.tail1234.ts.net:9443";

describe("frameSourceUrl", () => {
  test("picks the first same-origin local video", () => {
    expect(
      frameSourceUrl(
        [
          "https://www.youtube.com/watch?v=abc",
          "/media/Buzzcocks/S03E01.mp4",
          "/media/other.mp4",
        ],
        origin,
      ),
    ).toBe("/media/Buzzcocks/S03E01.mp4");
  });

  test("accepts an absolute URL on the site's own origin", () => {
    const url = `${origin}/media/ep.mp4`;
    expect(frameSourceUrl([url], origin)).toBe(url);
  });

  test("skips video files on other origins, since their frames can't be read", () => {
    expect(
      frameSourceUrl(["https://elsewhere.example/ep.mp4"], origin),
    ).toBeNull();
  });

  test("handles empty and missing input", () => {
    expect(frameSourceUrl(null, origin)).toBeNull();
    expect(frameSourceUrl([null, " "], origin)).toBeNull();
  });
});
