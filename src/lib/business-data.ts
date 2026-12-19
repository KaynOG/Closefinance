import { supabase } from "@/integrations/supabase/client";
import {
  BUSINESS_PAYMENT_LABELS,
  businessGrossMargin,
  EMPTY_BUSINESS_DATA,
  type BusinessCompany,
  type BusinessData,
  type BusinessExpenseKind,
  type BusinessMonthSummary,
  type BusinessPaymentMethod,
  type BusinessSaleLine,
  type OverdueClient,
} from "@/lib/business";

const BUSINESS_TABLES = [
  "business_clients", "business_suppliers", "business_products", "business_sales", "business_sale_items",
  "business_sale_installments", "business_expenses", "business_purchases", "business_purchase_installments",
] as const;
type BusinessTable = (typeof BUSINESS_TABLES)[number];
type Row = Record<string, unknown>;

async function fetchBusinessRows(table: BusinessTable, companyId: string): Promise<Row[]> {
  const rows: Row[] = [];
  const order = table === "business_sales" ? "sale_date" : table === "business_expenses" ? "expense_date" : table === "business_purchases" ? "purchase_date" : "created_at";
  for (let from = 0; ;) {
    const { data, error } = await supabase.from(table).select("*").eq("company_id", companyId)
      .order(order, { ascending: false }).order("id").range(from, from + 999);
    if (error) throw error;
    const page = (data ?? []) as unknown as Row[];
    rows.push(...page);
    if (page.length === 0) return rows;
    from += page.length;
  }
}

export function mapBusinessCompany(row: Row): BusinessCompany {
  return {
    id: String(row.id), userId: String(row.user_id), accessKeyId: row.access_key_id ? String(row.access_key_id) : null,
    name: String(row.name), logoPath: row.logo_path ? String(row.logo_path) : null, createdAt: String(row.created_at),
  };
}

export async function loadBusinessCompanies(userId: string): Promise<BusinessCompany[]> {
  return (await fetchCompanyRows(userId)).map(mapBusinessCompany);
}

async function fetchCompanyRows(userId: string): Promise<Row[]> {
  const rows: Row[] = [];
  for (let from = 0; ;) {
    const { data, error } = await supabase.from("business_companies").select("*").eq("user_id", userId)
      .order("created_at").order("id").range(from, from + 999);
    if (error) throw error;
    const page = (data ?? []) as unknown as Row[];
    if (page.length === 0) return rows;
    rows.push(...page);
    from += page.length;
  }
}

export async function loadBusinessData(companyId: string): Promise<BusinessData> {
  const [clients, suppliers, products, sales, saleItems, saleInstallments, expenses, purchases, purchaseInstallments] = await Promise.all(
    BUSINESS_TABLES.map(table => fetchBusinessRows(table, companyId)),
  );
  return {
    clients: (clients ?? []).map(row => ({ id: String(row.id), companyId: String(row.company_id), name: String(row.name), cpf: row.cpf ? String(row.cpf) : null, contact: row.contact ? String(row.contact) : null })),
    suppliers: (suppliers ?? []).map(row => ({ id: String(row.id), companyId: String(row.company_id), name: String(row.name), contact: String(row.contact), productName: String(row.product_name), notes: row.notes ? String(row.notes) : null })),
    products: (products ?? []).map(row => ({ id: String(row.id), companyId: String(row.company_id), name: String(row.name), price: Number(row.price), purchasePrice: row.purchase_price === null || row.purchase_price === undefined ? null : Number(row.purchase_price), stockQuantity: row.stock_quantity === null || row.stock_quantity === undefined ? null : Number(row.stock_quantity), unit: String(row.unit), active: Boolean(row.active) })),
    sales: (sales ?? []).map(row => ({ id: String(row.id), companyId: String(row.company_id), clientId: String(row.client_id), saleDate: String(row.sale_date), paymentMethod: String(row.payment_method) as BusinessPaymentMethod, totalAmount: Number(row.total_amount), installmentsTotal: Number(row.installments_total), notes: row.notes ? String(row.notes) : null, createdAt: String(row.created_at) })),
    saleItems: (saleItems ?? []).map(row => ({ id: String(row.id), companyId: String(row.company_id), saleId: String(row.sale_id), productId: String(row.product_id), productName: String(row.product_name), quantity: Number(row.quantity), unitPrice: Number(row.unit_price), purchaseUnitPrice: row.purchase_unit_price === null || row.purchase_unit_price === undefined ? null : Number(row.purchase_unit_price) })),
    saleInstallments: (saleInstallments ?? []).map(row => ({ id: String(row.id), companyId: String(row.company_id), saleId: String(row.sale_id), number: Number(row.number), amount: Number(row.amount), dueDate: String(row.due_date), received: Boolean(row.received), receivedDate: row.received_date ? String(row.received_date) : null })),
    expenses: (expenses ?? []).map(row => ({ id: String(row.id), companyId: String(row.company_id), name: String(row.name), amount: Number(row.amount), expenseDate: String(row.expense_date), kind: String(row.kind) as BusinessExpenseKind, supplierId: row.supplier_id ? String(row.supplier_id) : null, notes: row.notes ? String(row.notes) : null })),
    purchases: (purchases ?? []).map(row => ({ id: String(row.id), companyId: String(row.company_id), supplierId: String(row.supplier_id), totalAmount: Number(row.total_amount), purchaseDate: String(row.purchase_date), installmentsTotal: Number(row.installments_total), notes: row.notes ? String(row.notes) : null })),
    purchaseInstallments: (purchaseInstallments ?? []).map(row => ({ id: String(row.id), companyId: String(row.company_id), purchaseId: String(row.purchase_id), number: Number(row.number), amount: Number(row.amount), dueDate: String(row.due_date), paid: Boolean(row.paid), paidDate: row.paid_date ? String(row.paid_date) : null })),
  };
}

export interface BusinessDashboardData {
  summary: BusinessMonthSummary;
  series: Array<{ month: string; vendas: number; custos: number; investimentos: number }>;
  payments: Array<{ method: BusinessPaymentMethod; name: string; value: number }>;
  overdue: OverdueClient[];
  productTotals: Array<{ productId: string; name: string; value: number }>;
  margins: Array<{ productId: string; name: string; quantity: number; revenue: number; knownRevenue: number; cost: number; missingCost: number; gain: number; percent: number | null }>;
}

export async function loadBusinessDashboard(companyId: string, month: string): Promise<BusinessDashboardData> {
  const today = new Date();
  const todayValue = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const [{ data, error }, marginResult] = await Promise.all([
    supabase.rpc("business_dashboard", { p_company_id: companyId, p_month: month, p_today: todayValue }),
    supabase.rpc("business_product_margins", { p_company_id: companyId, p_month: month }),
  ]);
  if (error) throw error;
  if (marginResult.error) throw marginResult.error;
  const raw = data as unknown as {
    summary: BusinessMonthSummary;
    series: Array<{ month: string; vendas: number | string; custos: number | string; investimentos: number | string }>;
    payments: Array<{ method: BusinessPaymentMethod; value: number | string }>;
    overdue: Array<Omit<OverdueClient, "amount"> & { amount: number | string }>;
    productTotals?: Array<{ productId: string; name: string; value: number | string }>;
  };
  return {
    summary: Object.fromEntries(Object.entries(raw.summary).map(([key, value]) => [key, Number(value)])) as unknown as BusinessMonthSummary,
    series: (raw.series ?? []).map(point => ({ month: point.month, vendas: Number(point.vendas), custos: Number(point.custos), investimentos: Number(point.investimentos) })),
    payments: (raw.payments ?? []).map(item => ({ method: item.method, name: BUSINESS_PAYMENT_LABELS[item.method], value: Number(item.value) })),
    overdue: (raw.overdue ?? []).map(item => ({ ...item, amount: Number(item.amount), installments: Number(item.installments) })),
    productTotals: (raw.productTotals ?? []).map(item => ({ ...item, value: Number(item.value) })),
    margins: ((marginResult.data ?? []) as unknown as Row[]).map(row => {
      const knownRevenue = Number(row.knownRevenue);
      const cost = Number(row.cost);
      return { productId: String(row.productId), name: String(row.name), quantity: Number(row.quantity), revenue: Number(row.revenue), knownRevenue, cost, missingCost: Number(row.missingCost), ...businessGrossMargin(knownRevenue, cost) };
    }),
  };
}

export async function createBusinessSale(companyId: string, payload: {
  clientId: string;
  saleDate: string;
  paymentMethod: BusinessPaymentMethod;
  installmentsTotal: number;
  firstDueDate: string;
  notes: string;
  items: BusinessSaleLine[];
}) {
  const { data, error } = await supabase.rpc("create_business_sale", { p_payload: {
    company_id: companyId, client_id: payload.clientId, sale_date: payload.saleDate,
    payment_method: payload.paymentMethod, installments_total: payload.installmentsTotal,
    first_due_date: payload.firstDueDate, notes: payload.notes, items: payload.items.map(item => ({ product_id: item.productId, quantity: item.quantity, unit_price: item.unitPrice })),
  } });
  if (error) throw error;
  return data;
}

export async function createBusinessPurchase(companyId: string, payload: {
  supplierId: string;
  totalAmount: number;
  purchaseDate: string;
  installmentsTotal: number;
  firstDueDate: string;
  notes: string;
}) {
  const { data, error } = await supabase.rpc("create_business_purchase", { p_payload: {
    company_id: companyId, supplier_id: payload.supplierId, total_amount: payload.totalAmount,
    purchase_date: payload.purchaseDate, installments_total: payload.installmentsTotal,
    first_due_date: payload.firstDueDate, notes: payload.notes,
  } });
  if (error) throw error;
  return data;
}

export async function uploadBusinessLogo(file: File, userId: string, companyId: string): Promise<string> {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) throw new Error("Use uma logo PNG, JPG ou WebP.");
  if (file.size > 2 * 1024 * 1024) throw new Error("A logo deve ter no máximo 2 MB.");
  const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `${userId}/${companyId}/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage.from("business-logos").upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  return path;
}

export async function businessLogoUrl(path: string | null): Promise<string | null> {
  if (!path) return null;
  const { data, error } = await supabase.storage.from("business-logos").createSignedUrl(path, 3600);
  if (error) return null;
  return data.signedUrl;
}

export function emptyBusinessData(): BusinessData {
  return { ...EMPTY_BUSINESS_DATA };
}

const BACKUP_KEYS: Record<BusinessTable, string> = {
  business_clients: "clients",
  business_suppliers: "suppliers",
  business_products: "products",
  business_sales: "sales",
  business_sale_items: "saleItems",
  business_sale_installments: "saleInstallments",
  business_expenses: "expenses",
  business_purchases: "purchases",
  business_purchase_installments: "purchaseInstallments",
};

/** Full, owner-scoped rows for the encrypted local backup; access keys are never exported. */
export async function exportBusinessBackup(userId: string): Promise<Record<string, unknown>> {
  const companies = await fetchCompanyRows(userId);
  const payload: Record<string, unknown> = { companies };
  for (const table of BUSINESS_TABLES) payload[BACKUP_KEYS[table]] = [];
  const logos: Array<{ path: string; contentType: string; dataBase64: string }> = [];
  for (const company of companies) {
    const rows = await Promise.all(BUSINESS_TABLES.map(table => fetchBusinessRows(table, String(company.id))));
    rows.forEach((tableRows, index) => {
      const table = BUSINESS_TABLES[index];
      if (!table) return;
      const key = BACKUP_KEYS[table];
      payload[key] = [...(payload[key] as Row[]), ...tableRows];
    });
    const logoPath = typeof company.logo_path === "string" ? company.logo_path : "";
    if (logoPath) {
      const { data: blob, error: logoError } = await supabase.storage.from("business-logos").download(logoPath);
      if (logoError) throw logoError;
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let binary = "";
      for (let offset = 0; offset < bytes.length; offset += 8192) binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
      logos.push({ path: logoPath, contentType: blob.type || "image/png", dataBase64: btoa(binary) });
    }
  }
  payload.logos = logos;
  return payload;
}

/** Recreate private logo objects after the server has authorized the company rows. */
export async function restoreBusinessLogos(payload: unknown, userId: string): Promise<void> {
  if (!payload || typeof payload !== "object") return;
  const logos = (payload as { logos?: unknown }).logos;
  if (!Array.isArray(logos)) return;
  for (const item of logos) {
    if (!item || typeof item !== "object") continue;
    const logo = item as { path?: unknown; contentType?: unknown; dataBase64?: unknown };
    if (typeof logo.path !== "string" || typeof logo.dataBase64 !== "string" || !logo.path.startsWith(`${userId}/`)) continue;
    const contentType = typeof logo.contentType === "string" && ["image/png", "image/jpeg", "image/webp"].includes(logo.contentType) ? logo.contentType : "image/png";
    const binary = atob(logo.dataBase64);
    const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
    const { error } = await supabase.storage.from("business-logos").upload(logo.path, new Blob([bytes], { type: contentType }), { contentType, upsert: true });
    if (error) throw error;
  }
}
