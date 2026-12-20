import { describe, expect, it } from "vitest";
import {
  addBusinessMonths,
  buildBusinessInstallments,
  buildOverdueClients,
  businessSaleTotal,
  businessGrossMargin,
  businessPaymentBreakdown,
  buildBusinessSeries,
  redistributePendingSale,
  searchStockProducts,
  EMPTY_BUSINESS_DATA,
  isOptionalCpfValid,
  isValidCpf,
  summarizeBusinessMonth,
} from "../src/lib/business";

describe("gestão empresarial", () => {
  it("calcula ganho bruto pelo valor negociado menos compra e margem sobre a venda", () => {
    expect(businessGrossMargin(800, 400)).toEqual({ gain: 400, percent: 50 });
    expect(businessGrossMargin(100, 120)).toEqual({ gain: -20, percent: -20 });
    expect(businessGrossMargin(0, 10)).toEqual({ gain: -10, percent: null });
    expect(businessGrossMargin(19.9, 10.11).gain).toBe(9.79);
  });

  it("sugere desde a primeira letra apenas produtos ativos com saldo, ignorando acentos", () => {
    const product = { companyId: "c", price: 800, purchasePrice: 400, unit: "un", active: true, stockQuantity: 2 };
    const products = [
      { ...product, id: "a", name: "Água" },
      { ...product, id: "b", name: "Cama" },
      { ...product, id: "z", name: "Armário", stockQuantity: 0 },
      { ...product, id: "n", name: "Abajur", stockQuantity: null },
      { ...product, id: "i", name: "Almofada", active: false },
    ];
    expect(searchStockProducts(products, "a").map(item => item.id)).toEqual(["a"]);
    expect(searchStockProducts(products, " C ").map(item => item.id)).toEqual(["b"]);
    expect(searchStockProducts(products, "z")).toEqual([]);
  });
  it("divide parcelas em centavos sem alterar o total e ajusta fins de mês", () => {
    const installments = buildBusinessInstallments(100, 3, "2027-01-31");
    expect(installments.map(item => item.amount)).toEqual([33.34, 33.33, 33.33]);
    expect(installments.map(item => item.dueDate)).toEqual(["2027-01-31", "2027-02-28", "2027-03-31"]);
    expect(installments.reduce((sum, item) => sum + item.amount, 0)).toBeCloseTo(100);
    expect(addBusinessMonths("2028-01-31", 1)).toBe("2028-02-29");
  });

  it("soma os preços manualmente ajustados dos itens da venda", () => {
    expect(businessSaleTotal([
      { productId: "a", quantity: 2, unitPrice: 19.9 },
      { productId: "b", quantity: 1, unitPrice: 10.11 },
    ])).toBe(49.91);
  });

  it("separa vendas, custos, mercadorias e investimentos do mês sem duplicar compras", () => {
    const summary = summarizeBusinessMonth({
      ...EMPTY_BUSINESS_DATA,
      sales: [{ id: "s1", companyId: "c", clientId: "cl", saleDate: "2026-12-10", paymentMethod: "pix", totalAmount: 500, installmentsTotal: 1, notes: null, createdAt: "" }],
      saleInstallments: [{ id: "i1", companyId: "c", saleId: "s1", number: 1, amount: 500, dueDate: "2026-12-10", received: false, receivedDate: null }],
      expenses: [
        { id: "e1", companyId: "c", name: "Aluguel", amount: 100, expenseDate: "2026-12-01", kind: "cost", supplierId: null, notes: null },
        { id: "e2", companyId: "c", name: "Computador", amount: 80, expenseDate: "2026-12-02", kind: "investment", supplierId: null, notes: null },
      ],
      purchases: [{ id: "p1", companyId: "c", supplierId: "f", totalAmount: 120, purchaseDate: "2026-12-03", installmentsTotal: 2, notes: null }],
    }, "2026-12");
    expect(summary).toMatchObject({ sales: 500, costs: 220, merchandise: 120, investments: 80, outputs: 300, balance: 200, saleCount: 1 });
  });

  it("agrupa somente parcelas vencidas e não recebidas por cliente", () => {
    const overdue = buildOverdueClients({
      ...EMPTY_BUSINESS_DATA,
      clients: [
        { id: "a", companyId: "c", name: "Ana", cpf: null, contact: null },
        { id: "b", companyId: "c", name: "Bruno", cpf: null, contact: null },
      ],
      sales: [
        { id: "sa", companyId: "c", clientId: "a", saleDate: "2026-11-01", paymentMethod: "boleto", totalAmount: 100, installmentsTotal: 2, notes: null, createdAt: "" },
        { id: "sb", companyId: "c", clientId: "b", saleDate: "2026-12-01", paymentMethod: "pix", totalAmount: 50, installmentsTotal: 1, notes: null, createdAt: "" },
      ],
      saleInstallments: [
        { id: "1", companyId: "c", saleId: "sa", number: 1, amount: 50, dueDate: "2026-12-01", received: false, receivedDate: null },
        { id: "2", companyId: "c", saleId: "sa", number: 2, amount: 50, dueDate: "2026-12-15", received: false, receivedDate: null },
        { id: "3", companyId: "c", saleId: "sb", number: 1, amount: 50, dueDate: "2026-12-02", received: true, receivedDate: "2026-12-02" },
      ],
    }, "2026-12-17");
    expect(overdue).toHaveLength(1);
    expect(overdue[0]).toMatchObject({ clientName: "Ana", amount: 100, installments: 2, oldestDueDate: "2026-12-01" });
  });

  it("considera só parcelas com vencimento no mês, inclusive de vendas anteriores, em resumo, gráficos e pagamentos", () => {
    const data = {
      ...EMPTY_BUSINESS_DATA,
      sales: [{ id: "s", companyId: "c", clientId: "cl", saleDate: "2026-11-10", paymentMethod: "pix" as const, totalAmount: 900, installmentsTotal: 3, notes: null, createdAt: "" }],
      saleInstallments: ["2026-11-10", "2026-12-10", "2027-01-10"].map((dueDate, index) => ({ id: String(index), companyId: "c", saleId: "s", number: index + 1, amount: 300, dueDate, received: false, receivedDate: null })),
    };
    expect(summarizeBusinessMonth(data, "2026-12")).toMatchObject({ sales: 300, balance: 300, saleCount: 1 });
    expect(buildBusinessSeries(data, "2026-12", 2).map(item => item.vendas)).toEqual([300, 300]);
    expect(businessPaymentBreakdown(data, "2026-12").find(item => item.method === "pix")?.value).toBe(300);
    expect(summarizeBusinessMonth(data, "2027-02").sales).toBe(0);
  });

  it("redistribui o novo total da venda só nas pendentes, preservando recebimentos e centavos", () => {
    const installments = [true, false, false].map((received, index) => ({ id: String(index), companyId: "c", saleId: "s", number: index + 1, amount: 100, dueDate: "2026-12-10", received, receivedDate: received ? "2026-12-10" : null }));
    expect(redistributePendingSale(350.01, installments)).toEqual([100, 125.01, 125]);
    expect(() => redistributePendingSale(50, installments)).toThrow("valores já recebidos");
    expect(() => redistributePendingSale(400, installments.map(item => ({ ...item, received: true })))).toThrow();
    expect(() => redistributePendingSale(100, installments)).toThrow("pelo menos R$ 0,01");
    expect(() => redistributePendingSale(100.01, installments)).toThrow("pelo menos R$ 0,01");
    expect(redistributePendingSale(100.02, installments)).toEqual([100, 0.01, 0.01]);
  });

  it("aceita CPF em branco e valida o documento quando preenchido", () => {
    expect(isOptionalCpfValid("")).toBe(true);
    expect(isOptionalCpfValid("529.982.247-25")).toBe(true);
    expect(isValidCpf("111.111.111-11")).toBe(false);
    expect(isOptionalCpfValid("123")).toBe(false);
  });
});
