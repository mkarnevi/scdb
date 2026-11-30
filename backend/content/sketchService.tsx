import { ContentLink } from "@/app/components/ContentLink";
import prisma from "@/database/prisma";
import { contentResponse } from "@/shared/serviceResponse";
import {
  SKETCH_PAGE_SIZE,
  SketchGridData,
  selectSketch,
} from "@/shared/sketchGridBase";
import {
  collapseWhitespace,
  likeContainsPattern,
  transcriptSnippet,
} from "@/shared/transcript";
import { ListSearchParms, getBaseFindParams } from "./listHelper";

export async function getDistinctYears() {
  const seasons = await prisma.season.findMany({
    where: {
      sketches: {
        some: {},
      },
    },
    select: {
      year: true,
    },
    distinct: ["year"],
    orderBy: { year: "desc" },
  });

  return seasons.map((s) => s.year);
}

export async function getYearList(searchParams: ListSearchParms) {
  const seasons = await prisma.season.findMany({
    where: {
      sketches: {
        some: {},
      },
    },
    select: {
      year: true,
      _count: {
        select: { sketches: true },
      },
    },
  });

  // Aggregate sketch counts across multiple seasons in the same year
  const yearMap = new Map<number, number>();
  for (const season of seasons) {
    yearMap.set(
      season.year,
      (yearMap.get(season.year) || 0) + season._count.sketches,
    );
  }

  let years = [...yearMap.entries()].map(([year, sketchCount]) => ({
    id: year,
    year,
    sketchCount,
  }));

  // Search
  if (searchParams.search) {
    const s = searchParams.search;
    years = years.filter((y) => y.year.toString().includes(s));
  }

  // Filter
  if (
    searchParams.filterField &&
    searchParams.filterValue &&
    searchParams.filterOp
  ) {
    const { filterField, filterValue, filterOp } = searchParams;
    const numVal = parseInt(filterValue);
    if (!isNaN(numVal)) {
      years = years.filter((y) => {
        const val = filterField === "sketchCount" ? y.sketchCount : y.year;
        switch (filterOp) {
          case "=":
            return val === numVal;
          case "!=":
            return val !== numVal;
          case ">":
            return val > numVal;
          case ">=":
            return val >= numVal;
          case "<":
            return val < numVal;
          case "<=":
            return val <= numVal;
          default:
            return true;
        }
      });
    }
  }

  // Sort
  if (searchParams.sortField && searchParams.sortDir) {
    const { sortField, sortDir } = searchParams;
    years.sort((a, b) => {
      const aVal = sortField === "sketchCount" ? a.sketchCount : a.year;
      const bVal = sortField === "sketchCount" ? b.sketchCount : b.year;
      return sortDir === "asc" ? aVal - bVal : bVal - aVal;
    });
  } else {
    years.sort((a, b) => b.year - a.year);
  }

  const count = years.length;
  const { page, pageSize } = searchParams;
  const list = years.slice(
    (page - 1) * pageSize,
    (page - 1) * pageSize + pageSize,
  );

  return { list, count, dateGenerated: new Date() };
}

export async function getYearSketchGrid(
  yearFilter: Record<string, unknown>,
  page: number,
): Promise<SketchGridData> {
  const where = { season: yearFilter };

  const dbResults = await prisma.sketch.findMany({
    where,
    select: {
      ...selectSketch,
    },
    orderBy: {
      site_rating: "desc",
    },
    skip: (page - 1) * SKETCH_PAGE_SIZE,
    take: SKETCH_PAGE_SIZE,
  });

  const totalCount = await prisma.sketch.count({ where });

  const sketches = dbResults.map((s) => ({
    id: s.id,
    url_slug: s.url_slug,
    site_rating: s.site_rating,
    titleString: s.title,
    title: <ContentLink table="sketch" entry={s} />,
    subtitle: (
      <>
        <ContentLink table="show" entry={s.show} /> ({s.season?.year})
      </>
    ),
    image_cdnkey: s.image?.cdn_key,
    video_urls: s.video_urls,
    start_seconds: s.start_seconds,
    end_seconds: s.end_seconds,
  }));

  return {
    sketches,
    totalCount,
    totalPages: Math.ceil(totalCount / SKETCH_PAGE_SIZE),
  };
}

/** IDs of segments whose transcript contains `search`, ignoring line breaks
 * and repeated spaces on both sides */
async function findTranscriptMatches(search: string): Promise<number[]> {
  const rows = await prisma.$queryRaw<{ id: number }[]>`
    SELECT id FROM sketch
    WHERE transcript IS NOT NULL
      AND regexp_replace(transcript, '[[:space:]]+', ' ', 'g') ILIKE ${likeContainsPattern(search)}`;
  return rows.map((r) => r.id);
}

export async function getSketchList(searchParams: ListSearchParms) {
  const search = collapseWhitespace(searchParams.search ?? "");

  // Search is handled here rather than in getBaseFindParams so it can also
  // match transcripts
  const baseFindParams = getBaseFindParams({
    ...searchParams,
    search: undefined,
  });

  if (search) {
    const transcriptIds = await findTranscriptMatches(search);
    const searchWhere = {
      OR: [
        { title: { contains: search, mode: "insensitive" } },
        { id: { in: transcriptIds } },
      ],
    };
    baseFindParams.where = baseFindParams.where
      ? { AND: [baseFindParams.where, searchWhere] }
      : searchWhere;
  }

  const list = await prisma.sketch.findMany({
    ...baseFindParams,
    select: {
      id: true,
      title: true,
      url_slug: true,
      site_rating: true,
      posted_on_socials: true,
      google_indexing_requested_at: true,
      review_status: true,
      show: {
        select: {
          title: true,
        },
      },
      season: {
        select: {
          year: true,
        },
      },
      created_at: true,
    },
  });

  // get total count
  const count = await prisma.sketch.count({
    where: baseFindParams.where,
  });

  // Show where the search matched, for rows found by their transcript
  const transcripts = search
    ? await prisma.sketch.findMany({
        where: {
          id: { in: list.map((s) => s.id) },
          transcript: { not: null },
        },
        select: { id: true, transcript: true },
      })
    : [];
  const snippets = new Map(
    transcripts.map((t) => [
      t.id,
      transcriptSnippet(t.transcript ?? "", search),
    ]),
  );

  return {
    list: list.map((s) => ({
      ...s,
      transcript_match: snippets.get(s.id) ?? null,
    })),
    count,
    dateGenerated: new Date(),
  };
}

export async function getSketch(id: number) {
  const result = await prisma.sketch.findUnique({
    where: {
      id: id,
    },
    select: {
      id: true,
      url_slug: true,
      title: true,
      teaser: true,
      synopsis: true,
      notes: true,
      transcript: true,
      link_urls: true,
      site_rating: true,
      review_status: true,
      flag_note: true,
      google_indexing_requested_at: true,
      image: {
        select: {
          cdn_key: true,
        },
      },
      video_urls: true,
      start_seconds: true,
      end_seconds: true,
      show: {
        select: {
          id: true,
          url_slug: true,
          title: true,
          format: true,
        },
      },
      season: {
        select: {
          id: true,
          url_slug: true,
          year: true,
          number: true,
        },
      },
      episode: {
        select: {
          id: true,
          url_slug: true,
          number: true,
          air_date: true,
          // The episode's segments, for markers when they share a video file
          sketches: {
            select: {
              id: true,
              title: true,
              url_slug: true,
              start_seconds: true,
              end_seconds: true,
              video_urls: true,
            },
            where: { start_seconds: { not: null } },
            orderBy: { start_seconds: "asc" },
          },
        },
      },
      recurring_sketch: {
        select: {
          id: true,
          url_slug: true,
          title: true,
          _count: {
            select: {
              sketches: true,
            },
          },
        },
      },
      sketch_quotes: {
        select: {
          quote: true,
        },
        orderBy: {
          sequence: "asc",
        },
      },
      sketch_tags: {
        select: {
          tag: {
            select: {
              id: true,
              url_slug: true,
              name: true,
              category: {
                select: {
                  name: true,
                },
              },
              _count: {
                select: {
                  sketch_tags: true,
                },
              },
            },
          },
        },
        orderBy: {
          sequence: "asc",
        },
      },
      sketch_casts: {
        select: {
          character_name: true,
          character: {
            select: {
              name: true,
              id: true,
              url_slug: true,
            },
          },
          person: {
            select: {
              id: true,
              name: true,
              url_slug: true,
              person_images: {
                select: {
                  image: {
                    select: { cdn_key: true },
                  },
                },
                orderBy: [{ sequence: "asc" }, { id: "asc" }],
                take: 1,
              },
            },
          },
          role: true,
          minor_role: true,
          image: {
            select: {
              id: true,
              cdn_key: true,
            },
          },
        },
        orderBy: {
          sequence: "asc",
        },
      },
      sketch_credits: {
        select: {
          person: {
            select: {
              id: true,
              name: true,
              url_slug: true,
              person_images: {
                select: {
                  image: {
                    select: {
                      cdn_key: true,
                    },
                  },
                },
                orderBy: {
                  sequence: "asc",
                },
                take: 1,
              },
            },
          },
          role: true,
        },
        orderBy: {
          sequence: "asc",
        },
      },
    },
  });

  if (!result) {
    return null;
  }

  return {
    ...result,
    dateGenerated: new Date(),
  };
}

export async function getSketchBySlug(slug: string) {
  const result = await prisma.sketch.findUnique({
    where: { url_slug: slug },
    select: { id: true },
  });
  if (!result) return null;
  return getSketch(result.id);
}

export async function saveRating(
  userId: string,
  sketchId: number,
  rating: number | null,
) {
  await prisma.sketch_rating.upsert({
    where: {
      user_id_sketch_id: {
        user_id: userId,
        sketch_id: sketchId,
      },
    },
    update: {
      rating_value: rating,
      modified_by_id: userId,
      modified_at: new Date(),
    },
    create: {
      user_id: userId,
      sketch_id: sketchId,
      rating_value: rating,
      modified_by_id: userId,
      modified_at: new Date(),
    },
  });

  return await getRating(userId, sketchId);
}

export async function getRating(userId: string, sketchId: number) {
  const userRating = await prisma.sketch_rating.findUnique({
    where: {
      user_id_sketch_id: {
        user_id: userId,
        sketch_id: sketchId,
      },
    },
    select: {
      rating_value: true,
    },
  });

  const sketchRating = await prisma.sketch.findUnique({
    where: {
      id: sketchId,
    },
    select: {
      site_rating: true,
    },
  });

  return contentResponse({
    userRating: userRating?.rating_value || null,
    siteRating: sketchRating?.site_rating || null,
  });
}

export async function getSketchSitemap() {
  // Get sketch count
  const count = await prisma.sketch.count();

  if (count > 50_000) {
    throw new Error(
      "Google has a 50,000 url sitemap limit, we need to implement multiple sitemaps",
    );
  }

  // Get all the sketch urls
  const list = await prisma.sketch.findMany({
    select: {
      id: true,
      url_slug: true,
      // Not perfect as mapping changes aren't counted, and rating changes are counted
      modified_at: true,
    },
  });

  return list.map((sketch) => ({
    url: `https://www.sketchtv.lol/sketches/${sketch.url_slug}`,
    lastModified: sketch.modified_at.toISOString().split("T")[0],
  }));
}
