import { TableCms } from "../cmsTypes";

const recurringSketch: TableCms = {
  name: "recurring_sketch",
  label: "Recurring Series",
  title: ["${title} - ${show.title}"],
  fields: [
    {
      label: "Title",
      column: "title",
      type: "string",
    },
    {
      label: "Show",
      column: "show_id",
      type: "lookup",
      lookup: {
        table: "show",
        labelColumn: "title",
      },
    },
    {
      label: "Description",
      column: "description",
      type: "string",
      optional: true,
    },
    {
      label: "Link URLs",
      column: "link_urls",
      type: "list",
      optional: true,
    },
    {
      label: "Default Cast",
      type: "mapping",
      mappingTable: {
        name: "recurring_sketch_cast",
        navProp: "recurring_sketch_casts",
        label: "Default Cast",
        fields: [
          {
            label: "Character Name",
            column: "character_name",
            type: "string",
            optional: true,
          },
          {
            label: "Character Page",
            column: "character_id",
            type: "lookup",
            lookup: {
              table: "character",
              labelColumn: "name",
            },
            optional: true,
            helperText: "(Optional: If character has their own page)",
          },
          {
            label: "Minor Role (No Lines)",
            column: "minor_role",
            type: "bool",
          },
          {
            label: "Actor",
            column: "person_id",
            type: "lookup",
            optional: true,
            lookup: {
              table: "person",
              labelColumn: "name",
            },
          },
          {
            label: "Cast Role",
            column: "role",
            type: "enum",
            enum: "cast_role_type",
          },
        ],
      },
    },
    {
      label: "Lookup Slug",
      column: "lookup_slug",
      type: "string",
      templates: ["${show.title}: ${title}"],
    },
    {
      label: "URL Slug",
      column: "url_slug",
      type: "slug",
      derivedFrom: "lookup_slug",
    },
  ],
};

export default recurringSketch;
