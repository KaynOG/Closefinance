import { describe, expect, it } from "vitest";
import { allInstallmentsSettled } from "../src/lib/record-settlement";

describe("conclusão de dívidas e recebimentos", () => {
  it("permite concluir somente quando todas as parcelas estão marcadas", () => {
    expect(allInstallmentsSettled([{ paid: true }, { paid: true }])).toBe(true);
    expect(allInstallmentsSettled([{ received: true }, { received: true }])).toBe(true);
    expect(allInstallmentsSettled([{ paid: true }, { paid: false }])).toBe(false);
    expect(allInstallmentsSettled([{ received: true }, { received: false }])).toBe(false);
  });

  it("não permite concluir um registro sem parcelas", () => {
    expect(allInstallmentsSettled([])).toBe(false);
  });
});
