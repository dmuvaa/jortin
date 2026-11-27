import {defineArrayMember, defineField, defineType} from "sanity";
import {ThLargeIcon} from "@sanity/icons/ThLarge";

/**
 * Canonical table shape for Sanity Studio's built-in Portable Text table plugin.
 * Cells hold regular block content (bold, links, etc.).
 */
export const table = defineType({
  name: "table",
  title: "Table",
  type: "object",
  icon: ThLargeIcon,
  fields: [
    defineField({
      name: "headerRows",
      type: "number",
      title: "Header rows",
      initialValue: 1,
    }),
    defineField({
      name: "rows",
      type: "array",
      title: "Rows",
      of: [
        defineArrayMember({
          type: "object",
          name: "row",
          fields: [
            defineField({
              name: "cells",
              type: "array",
              of: [
                defineArrayMember({
                  type: "object",
                  name: "cell",
                  fields: [
                    defineField({
                      name: "value",
                      type: "array",
                      of: [defineArrayMember({type: "block"})],
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    }),
  ],
  preview: {
    select: {rows: "rows"},
    prepare({rows}) {
      const count = Array.isArray(rows) ? rows.length : 0;
      return {
        title: "Table",
        subtitle: `${count} row${count === 1 ? "" : "s"}`,
      };
    },
  },
});
