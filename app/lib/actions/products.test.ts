import { beforeEach, describe, expect, it, vi } from "vitest";

const updates: { table: string; row: Record<string, unknown>; column: string; value: unknown }[] = [];

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

vi.mock("../dal", () => ({
  getSessionUser: vi.fn(async () => ({ id: "user-1", isAdmin: true })),
}));

vi.mock("../supabase/server", () => ({
  createAdminClient: vi.fn(() => ({
    from(table: string) {
      return {
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: { id: "product-1" }, error: null }),
          }),
        }),
        update: (row: Record<string, unknown>) => ({
          eq: async (column: string, value: unknown) => {
            updates.push({ table, row, column, value });
            return { error: null };
          },
        }),
        delete: () => ({ eq: async () => ({ error: null }) }),
        insert: async () => ({ error: null }),
      };
    },
  })),
}));

import { updateProductAction } from "./products";

function baseForm(overrides: Record<string, string> = {}) {
  const fd = new FormData();
  fd.set("name", "Mono Panel 350W");
  fd.set("price_ngn", "185000");
  fd.set("stock", "12");
  fd.set("images", "[]");
  for (const [k, v] of Object.entries(overrides)) fd.set(k, v);
  return fd;
}

describe("updateProductAction", () => {
  beforeEach(() => {
    updates.length = 0;
  });

  it("saves when the slug is missing from the form (disabled slug field)", async () => {
    const fd = baseForm(); // no slug — exactly what a disabled input submits

    await expect(updateProductAction("mono-panel-350w", undefined, fd)).rejects.toThrow(
      "NEXT_REDIRECT:/admin/products/mono-panel-350w?saved=1",
    );

    expect(updates).toHaveLength(1);
    expect(updates[0].table).toBe("products");
    expect(updates[0].column).toBe("slug");
    expect(updates[0].value).toBe("mono-panel-350w");
    expect(updates[0].row.slug).toBe("mono-panel-350w");
    expect(updates[0].row.price_kobo).toBe(18_500_000);
    expect(updates[0].row.stock).toBe(12);
  });

  it("falls back to the URL slug when the form sends a blank slug", async () => {
    const fd = baseForm({ slug: "" });

    await expect(updateProductAction("mono-panel-350w", undefined, fd)).rejects.toThrow("NEXT_REDIRECT");

    expect(updates[0].row.slug).toBe("mono-panel-350w");
  });
});
