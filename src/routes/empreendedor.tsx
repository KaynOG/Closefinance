import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AlertTriangle, ArrowDownUp, Building2, ChevronRight, Contact, LayoutDashboard, PackageOpen, Pencil, Plus, ShoppingCart, UsersRound } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { AppDatePicker } from "@/components/AppDatePicker";
import { AppSelect } from "@/components/AppSelect";
import { GlassCard, GlassPanel, SectionTitle, Stat } from "@/components/ui-kit";
import { TutorialBox } from "@/components/TutorialBox";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BusinessAccessCard, BusinessCompanySettings } from "@/components/business/BusinessCompany";
import { BusinessSaleForm } from "@/components/business/BusinessSaleForm";
import { BusinessSalesList } from "@/components/business/BusinessSalesList";
import { BusinessExpenseForm } from "@/components/business/BusinessExpenseForm";
import { BusinessExpensesList } from "@/components/business/BusinessExpensesList";
import { BusinessPurchaseForm } from "@/components/business/BusinessPurchaseForm";
import { BusinessPurchasesList } from "@/components/business/BusinessPurchasesList";
import { BusinessCatalogs } from "@/components/business/BusinessCatalogs";
import { BusinessInventory, BusinessProductMargins } from "@/components/business/BusinessInventory";
import { useStore, formatBRL } from "@/lib/store";
import { isAdmin } from "@/lib/license";
import { businessLogoUrl, emptyBusinessData, loadBusinessCompanies, loadBusinessDashboard, loadBusinessData, type BusinessDashboardData } from "@/lib/business-data";
import { BUSINESS_PAYMENT_LABELS, formatBusinessDate, monthKey, type BusinessCompany, type BusinessData } from "@/lib/business";
import { notify } from "@/lib/notify";

const BusinessMonthlyChart = lazy(() => import("@/components/business/BusinessCharts").then(module => ({ default: module.BusinessMonthlyChart })));
const BusinessPaymentChart = lazy(() => import("@/components/business/BusinessCharts").then(module => ({ default: module.BusinessPaymentChart })));
const BusinessProductSalesChart = lazy(() => import("@/components/business/BusinessCharts").then(module => ({ default: module.BusinessProductSalesChart })));

type BusinessSection = "overview" | "sales" | "expenses" | "purchases" | "catalogs";
const sections: Array<{ id: BusinessSection; label: string; icon: typeof LayoutDashboard }> = [
  { id: "overview", label: "Visão geral", icon: LayoutDashboard },
  { id: "sales", label: "Vendas", icon: ShoppingCart },
  { id: "expenses", label: "Saídas", icon: ArrowDownUp },
  { id: "purchases", label: "Mercadorias", icon: PackageOpen },
  { id: "catalogs", label: "Cadastros", icon: Contact },
];

export const Route = createFileRoute("/empreendedor")({
  validateSearch: (search): { tab?: BusinessSection; month?: string } => {
    const candidate = search["tab"];
    const month = search["month"];
    return {
      tab: sections.some(section => section.id === candidate) ? candidate as BusinessSection : undefined,
      month: typeof month === "string" && /^\d{4}-\d{2}$/.test(month) ? month : undefined,
    };
  },
  head: () => ({ meta: [
    { title: "Empreendedor — CloseFinance" },
    { name: "description", content: "Gestão empresarial com vendas, clientes, produtos, fornecedores, custos, investimentos e compras parceladas." },
    { property: "og:title", content: "Empreendedor — CloseFinance" },
    { property: "og:description", content: "Painel mensal e gestão completa da sua empresa, separada das finanças pessoais." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: EntrepreneurPage,
});

function EntrepreneurPage() {
  const [, , user] = useStore();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/empreendedor" });
  const section = search.tab ?? "overview";
  const month = search.month ?? monthKey();
  const [admin, setAdmin] = useState(false);
  const [companies, setCompanies] = useState<BusinessCompany[]>([]);
  const [companyId, setCompanyId] = useState("");
  const [initialLoading, setInitialLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);
  const [data, setData] = useState<BusinessData>(emptyBusinessData);
  const [dashboard, setDashboard] = useState<BusinessDashboardData | null>(null);
  const [logo, setLogo] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const refreshGeneration = useRef(0);
  const identity = `${companyId}|${month}`;
  const activeIdentity = useRef(identity);
  activeIdentity.current = identity;
  const company = companies.find(item => item.id === companyId) ?? null;

  const reloadCompanies = useCallback(async (preferredId?: string) => {
    if (!user) return;
    const rows = await loadBusinessCompanies(user.id);
    setCompanies(rows);
    const stored = typeof window !== "undefined" ? localStorage.getItem(`cf_business_company_${user.id}`) : null;
    const nextId = preferredId && rows.some(row => row.id === preferredId) ? preferredId : stored && rows.some(row => row.id === stored) ? stored : rows[0]?.id ?? "";
    setCompanyId(nextId);
  }, [user]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setInitialLoading(true);
    Promise.all([loadBusinessCompanies(user.id), isAdmin(user.id)]).then(([rows, adminResult]) => {
      if (!active) return;
      setCompanies(rows); setAdmin(adminResult);
      const stored = localStorage.getItem(`cf_business_company_${user.id}`);
      setCompanyId(stored && rows.some(row => row.id === stored) ? stored : rows[0]?.id ?? "");
    }).catch(error => notify(error instanceof Error ? error.message : "Não foi possível carregar as empresas."))
      .finally(() => { if (active) setInitialLoading(false); });
    return () => { active = false; };
  }, [user?.id]);

  useEffect(() => {
    let active = true;
    setLogo(null);
    if (company?.logoPath) void businessLogoUrl(company.logoPath).then(url => { if (active) setLogo(url); });
    return () => { active = false; };
  }, [company?.logoPath]);

  const refresh = useCallback(async () => {
    const requestedIdentity = `${companyId}|${month}`;
    if (activeIdentity.current !== requestedIdentity) return;
    const generation = ++refreshGeneration.current;
    if (!companyId) { setData(emptyBusinessData()); setDashboard(null); return; }
    setDataLoading(true);
    try {
      const [nextData, nextDashboard] = await Promise.all([loadBusinessData(companyId), loadBusinessDashboard(companyId, month)]);
      if (generation !== refreshGeneration.current || activeIdentity.current !== requestedIdentity) return;
      setData(nextData); setDashboard(nextDashboard);
    } catch (error) {
      if (generation === refreshGeneration.current && activeIdentity.current === requestedIdentity) notify(error instanceof Error ? error.message : "Não foi possível atualizar os dados da empresa.");
    } finally {
      if (generation === refreshGeneration.current && activeIdentity.current === requestedIdentity) setDataLoading(false);
    }
  }, [companyId, month]);

  useEffect(() => {
    setData(emptyBusinessData()); setDashboard(null);
    void refresh();
  }, [refresh]);

  function selectCompany(id: string) {
    setCompanyId(id);
    if (user) localStorage.setItem(`cf_business_company_${user.id}`, id);
  }
  function setSection(tab: BusinessSection) {
    void navigate({ to: ".", search: previous => ({ ...previous, tab }) });
  }
  function setMonth(value: string) {
    void navigate({ to: ".", search: previous => ({ ...previous, month: value }) });
  }
  async function companyCreated(created: BusinessCompany) {
    setCompanies(current => current.some(item => item.id === created.id) ? current : [...current, created]);
    selectCompany(created.id); setAddOpen(false);
  }

  const chartSeries = useMemo(() => (dashboard?.series ?? []).map(point => {
    const date = new Date(`${point.month}-01T12:00:00`);
    return { ...point, label: date.toLocaleDateString("pt-BR", { month: "short", year: date.getMonth() === 0 ? "2-digit" : undefined }).replace(".", "") };
  }), [dashboard]);
  const monthSales = data.sales.filter(sale => sale.saleDate.startsWith(month));
  const monthPurchaseIds = new Set(data.purchases.filter(purchase => purchase.purchaseDate.startsWith(month)).map(purchase => purchase.id));
  const purchaseOutstanding = data.purchaseInstallments.filter(installment => monthPurchaseIds.has(installment.purchaseId) && !installment.paid).reduce((sum, installment) => sum + installment.amount, 0);

  return <AppShell>
    <TutorialBox storageKey="empreendedor" title="Como organizar sua empresa" steps={[
      "Ative uma empresa com a chave fornecida pelo ADM. O administrador pode criar a própria empresa diretamente.",
      "Em Cadastros, registre clientes com CPF opcional, fornecedores e produtos com preços de compra, venda e quantidade inicial em estoque.",
      "Em Mercadorias, ajuste o saldo disponível no Controle de estoque ao repor produtos.",
      "Gere vendas buscando produtos pela primeira letra, ajuste o preço negociado e acompanhe os recebimentos. A venda reduz o estoque; a margem bruta usa o custo salvo naquele momento.",
      "Registre saídas como custo ou investimento e compras de mercadoria com suas parcelas.",
      "Use o seletor de mês para comparar as parcelas que vencem em cada mês. O gráfico de produtos mostra separadamente o valor integral das vendas pela data da venda. Edite vendas em Vendas, preservando recebimentos confirmados.",
    ]} tip="Marque recebimentos e pagamentos somente quando realmente acontecerem; as parcelas vencidas alimentam o bloco de clientes atrasados." />
    <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="flex items-center gap-3"><div className="grid size-12 place-items-center rounded-2xl border border-primary/35 bg-primary/12 text-primary shadow-[var(--shadow-glow-violet)]"><Building2 className="size-6" /></div><div><p className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary">Gestão empresarial</p><h1 className="text-3xl font-bold lg:text-4xl">Empreendedor</h1></div></div>
      {company && <Button type="button" variant="outline" onClick={() => setAddOpen(true)}><Plus />Adicionar empresa</Button>}
    </header>

    {initialLoading ? <LoadingCard label="Carregando suas empresas…" /> : !user ? null : !company ? <BusinessAccessCard userId={user.id} admin={admin} onCreated={companyCreated} /> : <>
      <GlassPanel className="mb-4 p-4">
        <div className="grid items-end gap-3 lg:grid-cols-[minmax(0,1fr)_250px_190px_auto]">
          <div className="flex min-w-0 items-center gap-3"><div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-2xl border border-primary/25 bg-primary/10">{logo ? <img src={logo} alt={`Logo de ${company.name}`} width={56} height={56} fetchPriority="high" className="size-full object-cover" /> : <Building2 className="size-6 text-primary" />}</div><div className="min-w-0 flex-1"><span className="field-label">Empresa em gestão</span><AppSelect aria-label="Empresa em gestão" value={company.id} onChange={event => selectCompany(event.target.value)}>{companies.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</AppSelect></div></div>
          <label><span className="field-label">Mês do painel</span><AppDatePicker aria-label="Mês do painel da empresa" type="month" value={month} onChange={event => setMonth(event.target.value)} /></label>
          <div className="rounded-xl border border-border bg-muted/30 px-3 py-2.5"><p className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">Ambiente separado</p><p className="mt-1 text-xs font-semibold">Finanças da empresa</p></div>
          <Button type="button" variant="outline" onClick={() => setSettingsOpen(true)}><Pencil />Editar empresa</Button>
        </div>
      </GlassPanel>

      <nav aria-label="Seções da gestão empresarial" className="mb-5 flex gap-2 overflow-x-auto pb-1">{sections.map(item => <button key={item.id} type="button" aria-pressed={section === item.id} onClick={() => setSection(item.id)} className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition ${section === item.id ? "border-primary bg-primary text-primary-foreground shadow-[var(--shadow-glow-violet)]" : "border-border bg-muted/30 text-muted-foreground hover:border-primary/40 hover:text-foreground"}`}><item.icon className="size-4" />{item.label}</button>)}</nav>

      {dataLoading && !dashboard ? <LoadingCard label="Organizando os números da empresa…" /> : <>
        {section === "overview" && dashboard && <><Overview dashboard={dashboard} chartSeries={chartSeries} data={data} month={month} onShowSales={() => setSection("sales")} /><div className="mt-4 space-y-4"><BusinessProductMargins margins={dashboard.margins} /></div></>}
        {section === "sales" && <div className="space-y-4"><BusinessSaleForm companyId={company.id} clients={data.clients} products={data.products} onSaved={refresh} /><SectionTitle title="Vendas do mês" subtitle={`${monthSales.length} vendas · clique nas parcelas para confirmar recebimentos`} /><BusinessSalesList sales={data.sales} clients={data.clients} items={data.saleItems} installments={data.saleInstallments} month={month} onChanged={refresh} /></div>}
        {section === "expenses" && dashboard && <div className="space-y-4"><div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Stat label="Custos + mercadoria" value={formatBRL(dashboard.summary.costs)} accent="crimson" /><Stat label="Investimentos" value={formatBRL(dashboard.summary.investments)} accent="violet" /><Stat label="Total de saídas" value={formatBRL(dashboard.summary.outputs)} accent="yellow" /><Stat label="Resultado após saídas" value={formatBRL(dashboard.summary.balance)} accent={dashboard.summary.balance >= 0 ? "success" : "danger"} /></div><BusinessExpenseForm companyId={company.id} suppliers={data.suppliers} onSaved={refresh} /><SectionTitle title="Saídas do mês" subtitle="custos e investimentos lançados manualmente; mercadorias ficam na própria seção" /><BusinessExpensesList expenses={data.expenses} suppliers={data.suppliers} month={month} onChanged={refresh} /></div>}
        {section === "purchases" && dashboard && <div className="space-y-4"><div className="grid grid-cols-2 gap-3 lg:grid-cols-3"><Stat label="Mercadoria no mês" value={formatBRL(dashboard.summary.merchandise)} accent="yellow" /><Stat label="Parcelas em aberto" value={formatBRL(purchaseOutstanding)} accent="crimson" sub="das compras deste mês" /><Stat label="Compras registradas" value={String(data.purchases.filter(purchase => purchase.purchaseDate.startsWith(month)).length)} accent="violet" /></div><BusinessInventory key={company.id} companyId={company.id} products={data.products} onSaved={refresh} /><BusinessPurchaseForm companyId={company.id} suppliers={data.suppliers} onSaved={refresh} /><BusinessPurchasesList purchases={data.purchases} suppliers={data.suppliers} installments={data.purchaseInstallments} month={month} onChanged={refresh} /></div>}
        {section === "catalogs" && <BusinessCatalogs companyId={company.id} clients={data.clients} suppliers={data.suppliers} products={data.products} onSaved={refresh} />}
      </>}
      <BusinessCompanySettings company={company} userId={user.id} open={settingsOpen} onOpenChange={setSettingsOpen} onSaved={() => reloadCompanies(company.id)} />
    </>}

    {user && <Dialog open={addOpen} onOpenChange={setAddOpen}><DialogContent className="max-w-2xl bg-transparent border-none p-0 shadow-none"><DialogHeader className="sr-only"><DialogTitle>Adicionar empresa</DialogTitle><DialogDescription>Ative outra empresa com uma chave exclusiva.</DialogDescription></DialogHeader><BusinessAccessCard userId={user.id} admin={admin} onCreated={companyCreated} /></DialogContent></Dialog>}
  </AppShell>;
}

function Overview({ dashboard, chartSeries, data, month, onShowSales }: {
  dashboard: BusinessDashboardData;
  chartSeries: Array<{ month: string; label: string; vendas: number; custos: number; investimentos: number }>;
  data: BusinessData;
  month: string;
  onShowSales: () => void;
}) {
  const summary = dashboard.summary;
  const overdueTotal = dashboard.overdue.reduce((sum, client) => sum + client.amount, 0);
  const recentSales = data.sales.filter(sale => sale.saleDate.startsWith(month)).slice(0, 5);
  return <div className="space-y-4">
    <section className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Stat label="Parcelas de vendas do mês" value={formatBRL(summary.sales)} accent="success" sub={`${summary.saleCount} venda(s) com vencimento no mês`} /><Stat label="Saídas do mês" value={formatBRL(summary.outputs)} accent="crimson" sub={`${formatBRL(summary.costs)} custos · ${formatBRL(summary.investments)} invest.`} /><Stat label="Resultado" value={formatBRL(summary.balance)} accent={summary.balance >= 0 ? "success" : "danger"} sub="parcelas do mês menos todas as saídas" /><Stat label="Recebido no mês" value={formatBRL(summary.received)} accent="teal" sub={`${formatBRL(summary.dueThisMonth)} a receber com vencimento no mês`} /></section>

    <GlassCard className={dashboard.overdue.length ? "border-destructive/30" : ""}>
      <div className="flex flex-wrap items-start justify-between gap-3"><div className="flex items-start gap-3"><div className={`grid size-10 place-items-center rounded-xl ${dashboard.overdue.length ? "bg-destructive/12 text-destructive" : "bg-primary/10 text-primary"}`}><UsersRound className="size-5" /></div><div><h2 className="font-semibold">Devedores atrasados</h2><p className="mt-1 font-mono text-[11px] text-muted-foreground">clientes com parcelas vencidas e não recebidas</p></div></div><div className="text-right"><p className={`text-xl font-bold ${dashboard.overdue.length ? "text-destructive" : "text-primary"}`}>{formatBRL(overdueTotal)}</p><p className="font-mono text-[10px] text-muted-foreground">{dashboard.overdue.length} {dashboard.overdue.length === 1 ? "cliente" : "clientes"}</p></div></div>
      {!dashboard.overdue.length ? <p className="mt-4 rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm text-muted-foreground">Nenhum cliente com recebimento atrasado. Continue acompanhando os vencimentos.</p> : <div className="mt-4 grid gap-2 md:grid-cols-2 xl:grid-cols-3">{dashboard.overdue.map(client => <button key={client.clientId} type="button" onClick={onShowSales} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 p-3 text-left hover:border-destructive/50"><div className="min-w-0"><p className="truncate text-sm font-semibold">{client.clientName}</p><p className="font-mono text-[10px] text-muted-foreground">{client.cpf ?? "CPF não informado"}</p><p className="mt-1 text-[11px] text-destructive">{client.installments} {client.installments === 1 ? "parcela atrasada" : "parcelas atrasadas"} · desde {formatBusinessDate(client.oldestDueDate)}</p></div><div className="flex items-center gap-1"><strong className="font-mono text-sm text-destructive">{formatBRL(client.amount)}</strong><ChevronRight className="size-4 text-destructive" /></div></button>)}</div>}
    </GlassCard>

    <section className="grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(320px,0.8fr)]"><GlassCard><SectionTitle title="Parcelas de vendas × saídas" subtitle="somente vencimentos de cada mês · últimos seis meses" /><div className="h-80 min-w-0"><Suspense fallback={<ChartLoading />}><BusinessMonthlyChart data={chartSeries} /></Suspense></div></GlassCard><GlassCard><SectionTitle title="Formas de pagamento" subtitle="parcelas com vencimento no mês selecionado" /><div className="h-80 min-w-0"><Suspense fallback={<ChartLoading />}><BusinessPaymentChart data={dashboard.payments} /></Suspense></div></GlassCard></section>
    <GlassCard><SectionTitle title="Valor total vendido por produto" subtitle="valor integral dos itens vendidos no mês da venda, sem dividir em parcelas" /><div className="h-80 min-w-0"><Suspense fallback={<ChartLoading />}><BusinessProductSalesChart data={dashboard.productTotals} /></Suspense></div></GlassCard>

    <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]"><GlassCard><SectionTitle title="Vendas recentes do mês" subtitle="valores pela data da venda, sem duplicar parcelas" />{!recentSales.length ? <p className="py-6 text-center font-mono text-sm text-muted-foreground">Nenhuma venda neste mês.</p> : <ul className="divide-y divide-border">{recentSales.map(sale => { const client = data.clients.find(item => item.id === sale.clientId); return <li key={sale.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3"><div className="min-w-0"><p className="truncate text-sm font-medium">{client?.name ?? "Cliente removido"}</p><p className="font-mono text-[10px] text-muted-foreground">{formatBusinessDate(sale.saleDate)} · {BUSINESS_PAYMENT_LABELS[sale.paymentMethod]} · {sale.installmentsTotal} parcela(s)</p></div><strong className="font-mono text-sm text-primary">{formatBRL(sale.totalAmount)}</strong></li>; })}</ul>}</GlassCard><GlassCard><SectionTitle title="Composição das saídas" subtitle="sem lançamentos nas finanças pessoais" /><dl className="space-y-3 text-sm"><SummaryRow label="Custos manuais + mercadoria" value={summary.costs} /><SummaryRow label="↳ Somente mercadoria" value={summary.merchandise} /><SummaryRow label="Investimentos" value={summary.investments} /><div className="border-t border-border pt-3"><SummaryRow label="Total de saídas" value={summary.outputs} strong /></div></dl><p className="mt-4 rounded-xl bg-muted/30 p-3 text-[11px] leading-relaxed text-muted-foreground">Mercadorias entram pelo total e mês da compra. Não registre a mesma compra novamente em Saídas para evitar duplicidade.</p></GlassCard></section>
  </div>;
}

function SummaryRow({ label, value, strong = false }: { label: string; value: number; strong?: boolean }) {
  return <div className="flex items-center justify-between gap-3"><dt className="text-muted-foreground">{label}</dt><dd className={`font-mono ${strong ? "font-bold text-foreground" : ""}`}>{formatBRL(value)}</dd></div>;
}
function LoadingCard({ label }: { label: string }) {
  return <GlassCard className="grid min-h-48 place-items-center"><div className="text-center"><span className="mx-auto block size-8 animate-spin rounded-full border-2 border-primary/25 border-t-primary" /><p className="mt-3 font-mono text-xs text-muted-foreground">{label}</p></div></GlassCard>;
}
function ChartLoading() { return <div className="grid h-full place-items-center"><span className="size-7 animate-spin rounded-full border-2 border-primary/25 border-t-primary" /></div>; }
