export type BusinessPaymentMethod = "card" | "boleto" | "pix" | "promissoria";
export type BusinessExpenseKind = "cost" | "investment";

export interface BusinessCompany {
  id: string;
  userId: string;
  accessKeyId: string | null;
  name: string;
  logoPath: string | null;
  createdAt: string;
}

export interface BusinessClient {
  id: string;
  companyId: string;
  name: string;
  cpf: string | null;
  contact: string | null;
}

export interface BusinessSupplier {
  id: string;
  companyId: string;
  name: string;
  contact: string;
  productName: string;
  notes: string | null;
}

export interface BusinessProduct {
  id: string;
  companyId: string;
  name: string;
  price: number;
  purchasePrice: number | null;
  stockQuantity: number | null;
  unit: string;
  active: boolean;
}

export interface BusinessSale {
  id: string;
  companyId: string;
  clientId: string;
  saleDate: string;
  paymentMethod: BusinessPaymentMethod;
  totalAmount: number;
  installmentsTotal: number;
  notes: string | null;
  createdAt: string;
}

export interface BusinessSaleItem {
  id: string;
  companyId: string;
  saleId: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  purchaseUnitPrice: number | null;
}

export interface BusinessSaleInstallment {
  id: string;
  companyId: string;
  saleId: string;
  number: number;
  amount: number;
  dueDate: string;
  received: boolean;
  receivedDate: string | null;
}

export interface BusinessExpense {
  id: string;
  companyId: string;
  name: string;
  amount: number;
  expenseDate: string;
  kind: BusinessExpenseKind;
  supplierId: string | null;
  notes: string | null;
}

export interface BusinessPurchase {
  id: string;
  companyId: string;
  supplierId: string;
  totalAmount: number;
  purchaseDate: string;
  installmentsTotal: number;
  notes: string | null;
}

export interface BusinessPurchaseInstallment {
  id: string;
  companyId: string;
  purchaseId: string;
  number: number;
  amount: number;
  dueDate: string;
  paid: boolean;
  paidDate: string | null;
}

export interface BusinessData {
  clients: BusinessClient[];
  suppliers: BusinessSupplier[];
  products: BusinessProduct[];
  sales: BusinessSale[];
  saleItems: BusinessSaleItem[];
  saleInstallments: BusinessSaleInstallment[];
  expenses: BusinessExpense[];
  purchases: BusinessPurchase[];
  purchaseInstallments: BusinessPurchaseInstallment[];
}

export const EMPTY_BUSINESS_DATA: BusinessData = {
  clients: [], suppliers: [], products: [], sales: [], saleItems: [], saleInstallments: [],
  expenses: [], purchases: [], purchaseInstallments: [],
};

export const BUSINESS_PAYMENT_LABELS: Record<BusinessPaymentMethod, string> = {
  card: "Cartão",
  boleto: "Boleto",
  pix: "Pix",
  promissoria: "Promissória",
};

export function monthKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function todayISO(): string {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function addBusinessMonths(iso: string, amount: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return iso;
  const target = new Date(year, month - 1 + amount, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(day, lastDay));
  return `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, "0")}-${String(target.getDate()).padStart(2, "0")}`;
}

export function buildBusinessInstallments(total: number, count: number, firstDueDate: string): Array<{ number: number; amount: number; dueDate: string }> {
  const safeCount = Math.max(1, Math.min(120, Math.trunc(count) || 1));
  const totalCents = Math.max(1, Math.round(total * 100));
  const base = Math.floor(totalCents / safeCount);
  const remainder = totalCents % safeCount;
  return Array.from({ length: safeCount }, (_, index) => ({
    number: index + 1,
    amount: (base + (index < remainder ? 1 : 0)) / 100,
    dueDate: addBusinessMonths(firstDueDate, index),
  }));
}

export interface BusinessSaleLine {
  productId: string;
  quantity: number;
  unitPrice: number;
}

export function businessSaleTotal(items: BusinessSaleLine[]): number {
  const cents = items.reduce((sum, item) => sum + Math.round(item.quantity * item.unitPrice * 100), 0);
  return cents / 100;
}

export function searchStockProducts(products: BusinessProduct[], query: string): BusinessProduct[] {
  const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR").trim();
  const prefix = normalize(query);
  return products.filter(product => product.active && (product.stockQuantity ?? 0) > 0 && normalize(product.name).startsWith(prefix))
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

export function businessGrossMargin(revenue: number, cost: number): { gain: number; percent: number | null } {
  const gain = Math.round((revenue - cost) * 100) / 100;
  return { gain, percent: revenue > 0 ? gain / revenue * 100 : null };
}

export interface BusinessMonthSummary {
  sales: number;
  costs: number;
  investments: number;
  merchandise: number;
  outputs: number;
  balance: number;
  received: number;
  dueThisMonth: number;
  saleCount: number;
}

function sum(values: number[]): number {
  return Math.round(values.reduce((total, value) => total + value, 0) * 100) / 100;
}

export function summarizeBusinessMonth(data: BusinessData, month: string): BusinessMonthSummary {
  const monthExpenses = data.expenses.filter(expense => expense.expenseDate.startsWith(month));
  const merchandise = sum(data.purchases.filter(purchase => purchase.purchaseDate.startsWith(month)).map(purchase => purchase.totalAmount));
  const costs = sum(monthExpenses.filter(expense => expense.kind === "cost").map(expense => expense.amount)) + merchandise;
  const investments = sum(monthExpenses.filter(expense => expense.kind === "investment").map(expense => expense.amount));
  const received = sum(data.saleInstallments.filter(installment => installment.received && (installment.receivedDate ?? installment.dueDate).startsWith(month)).map(installment => installment.amount));
  const dueThisMonth = sum(data.saleInstallments.filter(installment => !installment.received && installment.dueDate.startsWith(month)).map(installment => installment.amount));
  const monthlyInstallments = data.saleInstallments.filter(installment => installment.dueDate.startsWith(month));
  const sales = sum(monthlyInstallments.map(installment => installment.amount));
  const outputs = sum([costs, investments]);
  return {
    sales, costs, investments, merchandise, outputs,
    balance: sum([sales, -outputs]),
    received, dueThisMonth, saleCount: new Set(monthlyInstallments.map(installment => installment.saleId)).size,
  };
}

export interface BusinessSeriesPoint {
  month: string;
  label: string;
  vendas: number;
  custos: number;
  investimentos: number;
}

export function buildBusinessSeries(data: BusinessData, selectedMonth: string, count = 6): BusinessSeriesPoint[] {
  const [year, month] = selectedMonth.split("-").map(Number);
  const anchor = year && month ? new Date(year, month - 1, 1) : new Date();
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(anchor.getFullYear(), anchor.getMonth() - count + index + 1, 1);
    const key = monthKey(date);
    const summary = summarizeBusinessMonth(data, key);
    return {
      month: key,
      label: date.toLocaleDateString("pt-BR", { month: "short", year: date.getMonth() === 0 ? "2-digit" : undefined }).replace(".", ""),
      vendas: summary.sales,
      custos: summary.costs,
      investimentos: summary.investments,
    };
  });
}

export interface OverdueClient {
  clientId: string;
  clientName: string;
  cpf: string | null;
  amount: number;
  installments: number;
  oldestDueDate: string;
  saleIds: string[];
}

export function buildOverdueClients(data: BusinessData, today: string): OverdueClient[] {
  const clients = new Map(data.clients.map(client => [client.id, client]));
  const sales = new Map(data.sales.map(sale => [sale.id, sale]));
  const groups = new Map<string, OverdueClient>();
  for (const installment of data.saleInstallments) {
    if (installment.received || installment.dueDate >= today) continue;
    const sale = sales.get(installment.saleId);
    if (!sale) continue;
    const client = clients.get(sale.clientId);
    const current = groups.get(sale.clientId) ?? {
      clientId: sale.clientId,
      clientName: client?.name ?? "Cliente removido",
      cpf: client?.cpf ?? null,
      amount: 0,
      installments: 0,
      oldestDueDate: installment.dueDate,
      saleIds: [],
    };
    current.amount += installment.amount;
    current.installments += 1;
    current.oldestDueDate = current.oldestDueDate < installment.dueDate ? current.oldestDueDate : installment.dueDate;
    if (!current.saleIds.includes(sale.id)) current.saleIds.push(sale.id);
    groups.set(sale.clientId, current);
  }
  return [...groups.values()].map(group => ({ ...group, amount: sum([group.amount]) })).sort((a, b) => b.amount - a.amount || a.oldestDueDate.localeCompare(b.oldestDueDate));
}

export function businessPaymentBreakdown(data: BusinessData, month: string): Array<{ method: BusinessPaymentMethod; name: string; value: number }> {
  return (Object.keys(BUSINESS_PAYMENT_LABELS) as BusinessPaymentMethod[]).map(method => ({
    method,
    name: BUSINESS_PAYMENT_LABELS[method],
    value: sum(data.saleInstallments.filter(installment => installment.dueDate.startsWith(month) && data.sales.some(sale => sale.id === installment.saleId && sale.paymentMethod === method)).map(installment => installment.amount)),
  }));
}

export function saleEditSnapshot(sale: BusinessSale, items: BusinessSaleItem[], installments: BusinessSaleInstallment[]) {
  return {
    sale: { clientId: sale.clientId, saleDate: sale.saleDate, paymentMethod: sale.paymentMethod, notes: sale.notes, totalAmount: sale.totalAmount },
    items: [...items].sort((a, b) => a.id.localeCompare(b.id)).map(item => ({ id: item.id, quantity: item.quantity, unitPrice: item.unitPrice })),
    installments: [...installments].sort((a, b) => a.id.localeCompare(b.id)).map(item => ({ id: item.id, amount: item.amount, dueDate: item.dueDate, received: item.received, receivedDate: item.receivedDate })),
  };
}

export function redistributePendingSale(total: number, installments: BusinessSaleInstallment[]): number[] {
  const remaining = Math.round(total * 100) - installments.filter(item => item.received).reduce((sum, item) => sum + Math.round(item.amount * 100), 0);
  const pending = installments.filter(item => !item.received).length;
  if (remaining < 0 || (!pending && remaining !== 0)) throw new Error("O total não pode alterar valores já recebidos.");
  if (pending && remaining < pending) throw new Error("Cada parcela pendente precisa ter pelo menos R$ 0,01. Aumente o total para redistribuir.");
  let index = 0;
  return installments.map(item => item.received ? item.amount : (Math.floor(remaining / pending) + (index++ < remaining % pending ? 1 : 0)) / 100);
}

export function formatCpf(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  return digits.replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

export function isOptionalCpfValid(value: string): boolean {
  return !value.replace(/\D/g, "") || isValidCpf(value);
}

export function isValidCpf(value: string): boolean {
  const cpf = value.replace(/\D/g, "");
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  const digit = (length: number) => {
    let total = 0;
    for (let index = 0; index < length; index += 1) total += Number(cpf[index]) * (length + 1 - index);
    const result = (total * 10) % 11;
    return result === 10 ? 0 : result;
  };
  return digit(9) === Number(cpf[9]) && digit(10) === Number(cpf[10]);
}

export function formatBusinessDate(iso: string): string {
  const [year, month, day] = iso.split("-");
  return year && month && day ? `${day}/${month}/${year}` : iso;
}
