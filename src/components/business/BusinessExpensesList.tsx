import { ArrowDownRight, Trash2, TrendingUp } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { appConfirm } from "@/lib/app-dialog";
import { GlassCard } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";
import { formatBusinessDate, type BusinessExpense, type BusinessSupplier } from "@/lib/business";
import { formatBRL } from "@/lib/store";
import { notify } from "@/lib/notify";

export function BusinessExpensesList({ expenses, suppliers, month, onChanged }: { expenses: BusinessExpense[]; suppliers: BusinessSupplier[]; month: string; onChanged: () => Promise<void> }) {
  const filtered = expenses.filter(expense => expense.expenseDate.startsWith(month));
  async function remove(expense: BusinessExpense) {
    if (!await appConfirm(`Apagar a saída "${expense.name}" de ${formatBRL(expense.amount)}?`)) return;
    const { error } = await supabase.from("business_expenses").delete().eq("id", expense.id);
    if (error) return notify("Não foi possível apagar a saída.");
    notify("Saída apagada."); await onChanged();
  }
  return <GlassCard><div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead><tr className="border-b border-border font-mono text-[10px] uppercase tracking-wider text-muted-foreground"><th className="pb-3">Saída</th><th className="pb-3">Classificação</th><th className="pb-3">Fornecedor</th><th className="pb-3">Data</th><th className="pb-3 text-right">Valor</th><th className="pb-3"><span className="sr-only">Ações</span></th></tr></thead><tbody className="divide-y divide-border">{!filtered.length ? <tr><td colSpan={6} className="py-8 text-center font-mono text-muted-foreground">Nenhuma saída no mês selecionado.</td></tr> : filtered.map(expense => <tr key={expense.id}><td className="py-3 pr-3"><div className="flex items-center gap-2"><span className={`grid size-8 place-items-center rounded-lg ${expense.kind === "cost" ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"}`}>{expense.kind === "cost" ? <ArrowDownRight className="size-4" /> : <TrendingUp className="size-4" />}</span><div><p className="font-medium">{expense.name}</p>{expense.notes && <p className="max-w-[260px] truncate text-xs text-muted-foreground">{expense.notes}</p>}</div></div></td><td className="py-3 pr-3"><span className={`rounded-md px-2 py-1 font-mono text-[10px] ${expense.kind === "cost" ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"}`}>{expense.kind === "cost" ? "Custo" : "Investimento"}</span></td><td className="py-3 pr-3 text-xs text-muted-foreground">{suppliers.find(supplier => supplier.id === expense.supplierId)?.name ?? "—"}</td><td className="py-3 pr-3 font-mono text-xs">{formatBusinessDate(expense.expenseDate)}</td><td className="py-3 pr-3 text-right font-mono font-semibold">{formatBRL(expense.amount)}</td><td className="py-3 text-right"><Button type="button" size="icon" variant="ghost" aria-label={`Apagar saída ${expense.name}`} onClick={() => remove(expense)}><Trash2 className="text-destructive" /></Button></td></tr>)}</tbody></table></div></GlassCard>;
}
