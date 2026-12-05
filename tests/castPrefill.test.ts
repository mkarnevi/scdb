import { describe, expect, test } from "vitest";
import { appendCastRows } from "../app/edit/[...table_id]/castPrefill";
import recurringSketch from "../backend/cms/tables/recurringSketchCms";
import sketch from "../backend/cms/tables/sketchCms";
import { MappingFieldCms, MappingTableCms } from "../backend/cms/cmsTypes";
import {
  CastPrefillRow,
  castRowsToAdd,
  isSameCast,
} from "../shared/castPrefill";

const lamarr: CastPrefillRow = {
  character_name: null,
  character_id: null,
  character_label: null,
  person_id: 1,
  person_label: "Mark Lamarr",
  role: "Host",
  minor_role: false,
};
const toni: CastPrefillRow = {
  character_name: "Swiss Toni",
  character_id: 7,
  character_label: "Swiss Toni",
  person_id: 2,
  person_label: "Charlie Higson",
  role: "Cast",
  minor_role: false,
};

describe("isSameCast", () => {
  test("same person matches when either has no character", () => {
    expect(
      isSameCast(
        { person_id: 1, character_id: null, character_name: null },
        { person_id: 1, character_id: 3, character_name: "X" },
      ),
    ).toBe(true);
  });

  test("same person playing a different character is a different part", () => {
    expect(
      isSameCast(
        { person_id: 2, character_id: 7, character_name: "Swiss Toni" },
        { person_id: 2, character_id: null, character_name: "Ted" },
      ),
    ).toBe(false);
  });

  test("rows without a person match on character name, ignoring case", () => {
    expect(
      isSameCast(
        { person_id: null, character_id: null, character_name: "Ted " },
        { person_id: null, character_id: null, character_name: "ted" },
      ),
    ).toBe(true);
    expect(
      isSameCast(
        { person_id: null, character_id: null, character_name: null },
        { person_id: null, character_id: null, character_name: null },
      ),
    ).toBe(false);
  });
});

describe("castRowsToAdd", () => {
  test("skips people already in the cast and duplicates in the defaults", () => {
    const existing = [
      { person_id: 1, character_id: null, character_name: null },
    ];
    expect(castRowsToAdd(existing, [lamarr, toni, toni])).toEqual([toni]);
  });
});

/** A fresh copy of the sketch editor's cast table, with one row in it */
function castTable(): MappingTableCms {
  const field = sketch.fields.find(
    (f): f is MappingFieldCms =>
      f.type == "mapping" && f.mappingTable.name == "sketch_cast",
  )!;
  const table = structuredClone(field.mappingTable);
  table.ids = [10];
  for (const f of table.fields) {
    f.values = [
      f.column == "person_id" ? 1 : f.column == "role" ? "Host" : null,
    ] as never;
    if (f.type == "lookup") {
      f.lookup.labelValues = [f.column == "person_id" ? "Mark Lamarr" : null];
    }
  }
  return table;
}

describe("appendCastRows", () => {
  test("adds new rows with negative IDs, values and lookup labels", () => {
    const table = castTable();
    expect(appendCastRows(table, [lamarr, toni])).toBe(1);
    expect(table.ids).toEqual([10, -1]);

    const value = (column: string) =>
      table.fields.find((f) => f.column == column)!.values![1];
    expect(value("person_id")).toBe(2);
    expect(value("character_id")).toBe(7);
    expect(value("character_name")).toBe("Swiss Toni");
    expect(value("role")).toBe("Cast");
    expect(value("minor_role")).toBe(false);
    expect(value("image_id")).toBeNull();

    const person = table.fields.find((f) => f.column == "person_id")!;
    expect(person.type == "lookup" && person.lookup.labelValues).toEqual([
      "Mark Lamarr",
      "Charlie Higson",
    ]);
    expect(table.fields.every((f) => f.modified?.[1] === true)).toBe(true);
  });

  test("adding the same series twice adds nothing the second time", () => {
    const table = castTable();
    appendCastRows(table, [toni]);
    expect(appendCastRows(table, [toni])).toBe(0);
    expect(table.ids).toEqual([10, -1]);
  });
});

describe("CMS config", () => {
  test("default cast columns are a subset of the segment cast columns", () => {
    const columns = (fields: { column?: string }[]) =>
      fields.map((f) => f.column).filter(Boolean);
    const series = recurringSketch.fields.find(
      (f): f is MappingFieldCms => f.type == "mapping",
    )!;
    const segment = sketch.fields.find(
      (f): f is MappingFieldCms =>
        f.type == "mapping" && f.mappingTable.name == "sketch_cast",
    )!;
    const segmentColumns = columns(segment.mappingTable.fields);
    for (const column of columns(series.mappingTable.fields)) {
      expect(segmentColumns).toContain(column);
    }
  });

  test("the segment's series lookup prefills the cast table", () => {
    const lookup = sketch.fields.find((f) => f.column == "recurring_sketch_id");
    expect(lookup?.type == "lookup" && lookup.prefillCast).toEqual({
      mappingTable: "sketch_cast",
    });
  });
});
