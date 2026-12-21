import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Calendar, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { CalendarSection } from "@/components/finance/CalendarSection";
import { ExpenseSection } from "@/components/finance/ExpenseSection";
import { IncomeSection } from "@/components/finance/IncomeSection";
import { isRouteAllowedForExperience } from "@/lib/experience-levels";
import { useStore } from "@/lib/store";

type FinanceSection = "ganhos" | "gastos" | "calendario";

const sections: Array<{ id: FinanceSection; label: string; icon: typeof TrendingUp }> = [
  { id: "ganhos", label: "Ganhos", icon: TrendingUp },
  { id: "gastos", label: "Gastos", icon: TrendingDown },
  { id: "calendario", label: "Calendário", icon: Calendar },
];

export const Route = createFileRoute("/financas")({
  validateSearch: (search): { tab?: FinanceSection } => {
    const candidate = search["tab"];
    return {
      tab: sections.some(section => section.id === candidate) ? candidate as FinanceSection : undefined,
    };
  },
  head: () => ({ meta: [
    { title: "Finanças — CloseFinance" },
    { name: "description", content: "Ganhos, gastos e calendário financeiro reunidos em uma única área." },
    { property: "og:title", content: "Finanças — CloseFinance" },
    { property: "og:description", content: "Registre entradas e saídas e acompanhe vencimentos sem trocar de área." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: FinancePage,
});

function FinancePage() {
  const [, , user] = useStore();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/financas" });
  const visibleSections = sections.filter(section =>
    section.id !== "calendario" || isRouteAllowedForExperience(user?.experienceLevel, "/calendario"),
  );
  const section: FinanceSection = search.tab && visibleSections.some(item => item.id === search.tab)
    ? search.tab
    : "ganhos";

  function setSection(tab: FinanceSection) {
    void navigate({ to: ".", search: previous => ({ ...previous, tab }) });
  }

  return <AppShell>
    <header className="mb-5 flex items-center gap-3">
      <div className="grid size-12 place-items-center rounded-2xl border border-primary/35 bg-primary/12 text-primary shadow-[var(--shadow-glow-violet)]">
        <Wallet className="size-6" />
      </div>
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary">Finanças pessoais</p>
        <h1 className="text-3xl font-bold lg:text-4xl">Finanças</h1>
        <p className="mt-1 text-sm text-muted-foreground">Ganhos, gastos e planejamento em um só lugar.</p>
      </div>
    </header>

    <nav aria-label="Seções das finanças pessoais" className="mb-5 flex gap-2 overflow-x-auto pb-1">
      {visibleSections.map(item => <button
        key={item.id}
        type="button"
        aria-pressed={section === item.id}
        onClick={() => setSection(item.id)}
        className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition ${section === item.id ? "border-primary bg-primary text-primary-foreground shadow-[var(--shadow-glow-violet)]" : "border-border bg-muted/30 text-muted-foreground hover:border-primary/40 hover:text-foreground"}`}
      >
        <item.icon className="size-4" />{item.label}
      </button>)}
    </nav>

    <div key={section} className="page-enter">
      {section === "ganhos" && <IncomeSection />}
      {section === "gastos" && <ExpenseSection />}
      {section === "calendario" && <CalendarSection />}
    </div>
  </AppShell>;
}
