import { describe, expect, it } from "vitest";
import { receivableIncomeCategoryId } from "../src/lib/receivable-income-category";

describe("categoria dos recebimentos de Devedores", () => {
  it("seleciona Renda extra e não Salário ou a categoria de gasto do cadastro", () => {
    expect(receivableIncomeCategoryId([
      { id: "salary", name: "Salário", kind: "income" },
      { id: "expense", name: "Renda extra", kind: "expense" },
      { id: "extra", name: "Renda extra", kind: "income" },
    ])).toBe("extra");
  });
  it("reconhece a categoria de renda independentemente de espaços e maiúsculas", () => {
    expect(receivableIncomeCategoryId([{ id: "extra", name: " RENDA EXTRA ", kind: "income" }])).toBe("extra");
  });
  it("não permite criar recebimento sem a categoria correta", () => {
    expect(() => receivableIncomeCategoryId([{ id: "salary", name: "Salário", kind: "income" }])).toThrow("Renda extra");
  });
});