import { ContentLink } from "@/app/components/ContentLink";
import { segmentLabel } from "@/shared/segmentLabel";
import DescriptionPanel from "@/app/components/DescriptionPanel";
import LinksPanel from "@/app/components/LinksPanel";
import MuiNextLink from "@/app/components/MuiNextLink";
import DateGeneratedFooter from "@/app/footer/DateGeneratedFooter";
import {
  getRecurringSketchBySlug,
  getRecurringSketchGrid,
  getRecurringSketchList,
} from "@/backend/content/recurringSketch";
import { getStaticPageCount } from "@/shared/ProcessEnv";
import {
  buildPageMeta,
  getMetaImagesForSketchGrid,
} from "@/shared/metaBuilder";
import { getContentPath } from "@/shared/tableNames";
import { buildPageTitle, enumNameToDisplayName } from "@/shared/utilities";
import AccordionHeader from "@/app/components/AccordionHeader";
import GroupsIcon from "@mui/icons-material/Groups";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Stack,
  Typography,
} from "@mui/material";
import { Metadata } from "next";
import { cache, Suspense } from "react";
import SketchGrid from "@/app/components/SketchGrid";
import { SlugPageProps, tryGetContentBySlug } from "@/app/contentBase";

// Cached for the life of the request only
const getCachedRecurringSketch = cache(async (slug: string) =>
  getRecurringSketchBySlug(slug),
);
const getCachedRecurringSketchGrid = cache(async (id: number) =>
  getRecurringSketchGrid(id, 1),
);

export async function generateMetadata({
  params,
}: SlugPageProps): Promise<Metadata> {
  const resolvedParams = await params;
  const slug = resolvedParams.slug;

  const recurringSketch = await getCachedRecurringSketch(slug);
  if (!recurringSketch) {
    return {};
  }

  const title = buildPageTitle(
    `${recurringSketch.title} - ${recurringSketch.show.title} Recurring`,
  );
  const description = `Comedy ${segmentLabel(recurringSketch.show.format, { plural: true, lowercase: true })} in the '${recurringSketch.title}' series on ${recurringSketch.show.title}`;
  const sketches = await getCachedRecurringSketchGrid(recurringSketch.id);

  return buildPageMeta(
    title,
    description,
    getContentPath("recurring-sketch", recurringSketch.url_slug),
    getMetaImagesForSketchGrid(sketches, 3),
  );
}

export const revalidate = 300; // 5 minutes

export async function generateStaticParams() {
  const recurringSketches = await getRecurringSketchList({
    page: 1,
    pageSize: getStaticPageCount(),
  });

  return recurringSketches.list.map((recurringSketch) => ({
    slug: recurringSketch.url_slug,
  }));
}

export default async function RecurringSketchPage({ params }: SlugPageProps) {
  // Data fetching
  const recurringSketch = await tryGetContentBySlug(
    params,
    getCachedRecurringSketch,
  );

  async function getSketchData(page: number) {
    "use server";
    return await getRecurringSketchGrid(recurringSketch.id, page);
  }

  const sketchData = await getCachedRecurringSketchGrid(recurringSketch.id);
  const format = recurringSketch.show.format;
  const segmentsLabel = segmentLabel(format, { plural: true });

  // Rendering
  return (
    <>
      <Box style={{ marginTop: 32, marginBottom: 32 }}>
        <Typography component="h1" variant="h4">
          {recurringSketch.title}
        </Typography>
        <Typography component="div" variant="subtitle1" color="textSecondary">
          <MuiNextLink href={"/recurring-sketches"} prefetch={false}>
            Recurring {segmentLabel(format)}
          </MuiNextLink>
          {" on "}
          <ContentLink mui table="show" entry={recurringSketch.show} />
        </Typography>
      </Box>
      <DescriptionPanel description={recurringSketch.description} />
      {recurringSketch.recurring_sketch_casts.length > 0 && (
        <Box sx={{ mb: 4 }}>
          <Accordion defaultExpanded>
            <AccordionSummary aria-controls="series-cast-content">
              <AccordionHeader icon={<GroupsIcon />}>Cast</AccordionHeader>
            </AccordionSummary>
            <AccordionDetails id="series-cast-content">
              <Stack spacing={0.75}>
                {recurringSketch.recurring_sketch_casts.map((cast) => (
                  <Typography key={cast.id} variant="body1">
                    <ContentLink mui table="person" entry={cast.person}>
                      {cast.person?.name ?? "Unknown"}
                    </ContentLink>
                    {(cast.character || cast.character_name) && (
                      <>
                        {" as "}
                        <ContentLink
                          mui
                          table="character"
                          entry={cast.character}
                        >
                          {cast.character?.name ?? cast.character_name}
                        </ContentLink>
                      </>
                    )}
                    <Typography
                      component="span"
                      variant="body2"
                      color="text.secondary"
                    >
                      {" · "}
                      {enumNameToDisplayName(cast.role)}
                      {cast.minor_role ? ", minor role" : ""}
                    </Typography>
                  </Typography>
                ))}
              </Stack>
            </AccordionDetails>
          </Accordion>
        </Box>
      )}
      <Suspense fallback={<div>Loading {segmentsLabel.toLowerCase()}...</div>}>
        <SketchGrid
          initialData={sketchData}
          getData={getSketchData}
          title={segmentsLabel}
        />
      </Suspense>
      <LinksPanel link_urls={recurringSketch.link_urls} />
      <DateGeneratedFooter genDate={new Date()} type="page" />
    </>
  );
}
