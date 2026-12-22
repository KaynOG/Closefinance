import { createFileRoute, Link } from "@tanstack/react-router";
import { HandCoins, Receipt } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { DebtSection } from "@/components/finance/DebtSection";
import { ReceivableSection } from "@/components/finance/ReceivableSection";

export const Route = createFileRoute("/dividas")({
  validateSearch: (search): { tab?: string } => ({
    ...(typeof search["tab"] === "string" ? { tab: search["tab"] } : {}),
  }),
  head: () => ({ meta: [
    { title: "Dívidas e devedores — CloseFinance" },
    { name: "description", content: "Acompanhe suas dívidas e valores a receber em uma única área, com partições internas." },
    { property: "og:title", content: "Dívidas e devedores — CloseFinance" },
    { property: "og:description", content: "Organize parcelas a pagar e a receber sem trocar de área." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: DebtsPage,
});

function DebtsPage() {
  const { tab } = Route.useSearch();
  const section = tab === "devedores" ? "devedores" : "dividas";

  return <AppShell>
    <header className="mb-5 flex items-center gap-3">
      <div className="grid size-12 shrink-0 place-items-center rounded-2xl border border-primary/35 bg-primary/12 text-primary shadow-[var(--shadow-glow-violet)]">
        <HandCoins className="size-6" />
      </div>
      <div className="min-w-0">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary">Finanças pessoais</p>
        <h1 className="text-3xl font-bold lg:text-4xl">Dívidas e devedores</h1>
        <p className="mt-1 text-sm text-muted-foreground">Parcelas a pagar e a receber em um só lugar.</p>
      </div>
    </header>

    <nav aria-label="Seções de dívidas e devedores" className="mb-5 flex gap-2 overflow-x-auto pb-1">
      {[
        { id: "dividas", label: "Dívidas", icon: Receipt },
        { id: "devedores", label: "Devedores", icon: HandCoins },
      ].map(item => <Link
        key={item.id}
        to="/dividas"
        search={{ tab: item.id }}
        resetScroll={false}
        aria-current={section === item.id ? "page" : undefined}
        data-sound="nav"
        className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition ${section === item.id ? "border-primary bg-primary text-primary-foreground shadow-[var(--shadow-glow-violet)]" : "border-border bg-muted/30 text-muted-foreground hover:border-primary/40 hover:text-foreground"}`}
      >
        <item.icon className="size-4" />{item.label}
      </Link>)}
    </nav>

    <div key={section} className="page-enter">
      {section === "dividas" ? <DebtSection /> : <ReceivableSection />}
    </div>
  </AppShell>;
}