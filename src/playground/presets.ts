export interface Preset {
  id: string;
  label: string;
  snapshot: object;
  request: object;
  /** The item the explanation starts on. */
  item: string;
}

// One fixed instant, so a preset gives the same answer on every visit.
const clock = { now: 1796126400000, offsetMinutes: 0 };

const books: Preset = {
  id: "books",
  label: "Books: short reads not finished",
  snapshot: {
    format: "snapshot",
    version: 1,
    fields: {
      title: { kind: "string" },
      author: { kind: "string" },
      pages: { kind: "number" },
      genres: { kind: "set" },
      finished: { kind: "boolean" },
    },
    roles: { name: "title" },
    items: [
      {
        id: 1,
        values: {
          title: "The Quiet Orchard",
          author: "M. Hale",
          pages: 212,
          genres: ["fiction"],
          finished: false,
        },
      },
      {
        id: 2,
        values: {
          title: "Rivers of Salt",
          author: "J. Okafor",
          pages: 488,
          genres: ["history"],
          finished: false,
        },
      },
      {
        id: 3,
        values: {
          title: "A Small Guide to Knots",
          author: "P. Lind",
          pages: 96,
          genres: ["craft"],
          finished: true,
        },
      },
      {
        id: 4,
        values: {
          title: "Night Ferry",
          author: "S. Varga",
          pages: { state: "loading" },
          genres: ["fiction", "mystery"],
          finished: false,
        },
      },
      {
        id: 5,
        values: {
          title: "Bread Every Day",
          author: "A. Moreau",
          pages: 254,
          genres: ["cooking"],
          finished: false,
        },
      },
    ],
  },
  request: {
    viewId: "short-reads",
    source: {
      kind: "filter",
      condition: {
        match: "all",
        conditions: [
          { field: "pages", operator: "lessThan", value: 300 },
          { field: "finished", operator: "equals", value: false },
        ],
      },
    },
    sort: { keys: "title" },
    limit: 10,
    seed: 1,
    clock,
  },
  item: "4",
};

const ranked: Preset = {
  id: "ranked",
  label: "Books: unfinished, no history, best matches first",
  snapshot: books.snapshot,
  request: {
    viewId: "next-read",
    source: {
      kind: "filter",
      condition: {
        required: [{ field: "finished", operator: "equals", value: false }],
        excluded: [{ field: "genres", operator: "has", value: "history" }],
      },
    },
    rankings: {
      match: {
        preferred: [
          { condition: { field: "pages", operator: "lessThan", value: 300 }, weight: 2 },
          { condition: { field: "genres", operator: "has", value: "fiction" } },
        ],
      },
    },
    sort: { keys: ["match", "title"] },
    limit: 10,
    seed: 1,
    clock,
  },
  item: "2",
};

const products: Preset = {
  id: "products",
  label: "Products: garden picks and cheap finds, interleaved",
  snapshot: {
    format: "snapshot",
    version: 1,
    fields: {
      name: { kind: "string" },
      price: { kind: "number" },
      category: { kind: "enum", values: ["kitchen", "garden", "office"] },
      inStock: { kind: "boolean" },
    },
    roles: { name: "name" },
    items: [
      { id: 10, values: { name: "Watering can", price: 24, category: "garden", inStock: true } },
      { id: 11, values: { name: "Seed tray", price: 8, category: "garden", inStock: true } },
      { id: 12, values: { name: "Pruning shears", price: 31, category: "garden", inStock: false } },
      { id: 13, values: { name: "Desk lamp", price: 45, category: "office", inStock: true } },
      { id: 14, values: { name: "Pencil cup", price: 6, category: "office", inStock: true } },
      { id: 15, values: { name: "Tea towel", price: 9, category: "kitchen", inStock: true } },
      { id: 16, values: { name: "Garden kneeler", price: 19, category: "garden", inStock: true } },
    ],
  },
  request: {
    viewId: "front-page",
    source: {
      kind: "composite",
      combine: "union",
      children: [
        {
          source: {
            kind: "filter",
            condition: {
              match: "all",
              conditions: [
                { field: "category", operator: "isAnyOf", value: ["garden"] },
                { field: "inStock", operator: "equals", value: true },
              ],
            },
          },
          sort: { keys: "price", reverse: true },
          limit: 2,
        },
        {
          source: {
            kind: "filter",
            condition: { field: "price", operator: "lessThan", value: 10 },
          },
          sort: { keys: "price" },
          limit: 3,
        },
      ],
    },
    limit: 6,
    seed: 1,
    clock,
  },
  item: "12",
};

const tasks: Preset = {
  id: "tasks",
  label: "Tasks: open, most urgent first",
  snapshot: {
    format: "snapshot",
    version: 1,
    fields: {
      title: { kind: "string" },
      priority: { kind: "enum", values: ["low", "normal", "high"] },
      due: { kind: "date" },
      done: { kind: "boolean" },
      tags: { kind: "set" },
    },
    roles: { name: "title" },
    items: [
      {
        id: "t1",
        values: {
          title: "Renew the domain",
          priority: "high",
          due: "2026-12-03",
          done: false,
          tags: ["admin"],
        },
      },
      {
        id: "t2",
        values: {
          title: "Plan the team lunch",
          priority: "low",
          due: "2026-12-20",
          done: false,
          tags: ["team"],
        },
      },
      {
        id: "t3",
        values: {
          title: "Fix the login typo",
          priority: "normal",
          due: "2026-12-02",
          done: true,
          tags: ["bug"],
        },
      },
      {
        id: "t4",
        values: {
          title: "Write the release notes",
          priority: "normal",
          due: { state: "unknown" },
          done: false,
          tags: ["docs"],
        },
      },
      {
        id: "t5",
        values: {
          title: "Back up the shared drive",
          priority: "high",
          due: "2026-12-10",
          done: false,
          tags: ["admin"],
        },
      },
    ],
  },
  request: {
    viewId: "open-tasks",
    source: {
      kind: "filter",
      condition: { field: "done", operator: "equals", value: false },
    },
    sort: { keys: ["priority", "due"], reverse: [true, false] },
    limit: 10,
    seed: 1,
    clock,
  },
  item: '"t4"',
};

export const PRESETS: readonly Preset[] = [books, products, tasks, ranked];

export const asText = (value: object) => JSON.stringify(value, null, 2);
