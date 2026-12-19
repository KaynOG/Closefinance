import { beforeEach, describe, expect, it, vi } from "vitest";

const mocked = vi.hoisted(() => ({
  tables: {} as Record<string, Record<string, unknown>[]>,
  offsets: [] as Array<{ table: string; from: number }>,
  download: vi.fn(),
  upload: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  from: (table: string) => {
    const builder = {
      select: () => builder,
      eq: () => builder,
      order: () => builder,
      range: async (from: number) => {
        mocked.offsets.push({ table, from });
        // Simulate a project response cap smaller than the requested page size.
        return { data: (mocked.tables[table] ?? []).slice(from, from + 2), error: null };
      },
    };
    return builder;
  },
  storage: { from: () => ({ download: mocked.download, upload: mocked.upload }) },
} }));
import { exportBusinessBackup, restoreBusinessLogos } from "../src/lib/business-data";

describe("backup empresarial", () => {
  beforeEach(() => {
    mocked.tables = { business_companies: [{ id: "company", user_id: "owner", name: "Empresa" }] };
    mocked.offsets = [];
    mocked.download.mockReset();
    mocked.upload.mockReset().mockResolvedValue({ error: null });
  });

  it("preserva todos os registros mesmo quando a resposta tem um limite menor", async () => {
    mocked.tables["business_products"] = [{ id: "a", stock_quantity: 4, purchase_price: 400 }, { id: "b" }, { id: "c" }];
    mocked.tables["business_sale_items"] = [{ id: "item", purchase_unit_price: 400 }];
    const payload = await exportBusinessBackup("owner");
    expect(payload["products"]).toEqual([{ id: "a", stock_quantity: 4, purchase_price: 400 }, { id: "b" }, { id: "c" }]);
    expect(payload["saleItems"]).toEqual([{ id: "item", purchase_unit_price: 400 }]);
    expect(mocked.offsets.filter(item => item.table === "business_products").map(item => item.from)).toEqual([0, 2, 3]);
  });

  it("inclui os bytes da logo privada e os restaura no mesmo caminho", async () => {
    mocked.tables["business_companies"] = [{ id: "company", user_id: "owner", name: "Empresa", logo_path: "owner/company/logo.png" }];
    mocked.download.mockResolvedValue({ data: new Blob([new Uint8Array([1, 2, 3])], { type: "image/png" }), error: null });
    const payload = await exportBusinessBackup("owner");
    expect(payload["logos"]).toEqual([{ path: "owner/company/logo.png", contentType: "image/png", dataBase64: "AQID" }]);
    await restoreBusinessLogos(payload, "owner");
    expect(mocked.upload).toHaveBeenCalledWith("owner/company/logo.png", expect.any(Blob), { contentType: "image/png", upsert: true });
    const blob = mocked.upload.mock.calls[0]?.[1] as Blob;
    expect(Array.from(new Uint8Array(await blob.arrayBuffer()))).toEqual([1, 2, 3]);
  });

  it("não restaura uma logo em caminho de outra conta", async () => {
    await restoreBusinessLogos({ logos: [{ path: "another/company/logo.png", dataBase64: "AQID" }] }, "owner");
    expect(mocked.upload).not.toHaveBeenCalled();
  });
});
