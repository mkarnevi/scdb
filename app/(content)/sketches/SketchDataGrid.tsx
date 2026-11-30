"use client";

import { ContentLink } from "@/app/components/ContentLink";
import { ListSearchParms } from "@/backend/content/listHelper";
import { review_status_type } from "@/shared/enums";
import { TranscriptMatch } from "@/shared/transcript";
import { GridColDef, GridRenderCellParams } from "@mui/x-data-grid";
import BaseDataGrid from "../BaseDataGrid";
import { Button } from "@mui/material";

interface SketchDataGridProps {
  basePath?: string;
  rows: {
    id: number;
    title: string;
    show__title: string;
    season__year: number | undefined;
    url_slug: string;
    site_rating: number | null;
    review_status: string;
    transcript_match?: TranscriptMatch | null;
  }[];
  searchParams: ListSearchParms;
  totalRowCount: number;
}

export default function SketchDataGrid({
  basePath = "sketches",
  rows,
  searchParams,
  totalRowCount,
}: SketchDataGridProps) {
  // Constants
  type SketchRow = (typeof rows)[number];

  const hasTranscriptMatches = rows.some((row) => row.transcript_match);

  const columns: GridColDef[] = [
    { field: "id", headerName: "ID", type: "number", width: 80 },
    {
      field: "title",
      flex: 1,
      headerName: "Sketch",
      renderCell: (
        params: GridRenderCellParams<SketchRow, SketchRow["title"]>,
      ) => {
        const sketch = params.row;
        return <ContentLink mui entry={sketch} table="sketch" />;
      },
    },
    ...(hasTranscriptMatches
      ? [
          {
            field: "transcript_match",
            flex: 2,
            minWidth: 240,
            headerName: "Transcript",
            sortable: false,
            filterable: false,
            renderCell: (
              params: GridRenderCellParams<
                SketchRow,
                SketchRow["transcript_match"]
              >,
            ) => {
              const match = params.value;
              if (!match) return null;
              return (
                <span
                  title={match.before + match.match + match.after}
                  style={{ fontStyle: "italic" }}
                >
                  {match.before}
                  <mark
                    style={{
                      background: "transparent",
                      color: "inherit",
                      fontWeight: 700,
                    }}
                  >
                    {match.match}
                  </mark>
                  {match.after}
                </span>
              );
            },
          } satisfies GridColDef,
        ]
      : []),
    { field: "site_rating", headerName: "Rating", type: "number" },
    { field: "show__title", headerName: "Show", type: "string" },
    {
      field: "season__year",
      headerName: "Year",
      type: "number",
      valueFormatter: (value?: number) => value?.toString(),
    },
    {
      field: "review_status",
      headerName: "Review Status",
      type: "singleSelect",
      valueOptions: Object.values(review_status_type),
      width: 150,
    },
    {
      field: "posted_on_socials",
      headerName: "Posted",
      type: "boolean",
    },
  ];

  return (
    <BaseDataGrid
      basePath={basePath}
      columns={columns}
      columnVisibilityModel={{
        id: false,
        review_status: false,
        posted_on_socials: false,
      }}
      searchParams={searchParams}
      rows={rows}
      totalRowCount={totalRowCount}
      toolbar={
        <Button
          component="a"
          href="/recurring-sketches"
          size="small"
          style={{ marginLeft: 16 }}
        >
          List Recurring Series
        </Button>
      }
    />
  );
}
