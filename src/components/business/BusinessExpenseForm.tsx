import { useState } from "react";
import { Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AppDatePicker } from "@/components/AppDatePicker";
import { AppSelect } from "@/components/AppSelect";
import { GlassCard, SectionTitle } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";
import { todayISO, type BusinessExpenseKind, type BusinessSupplier } from "@/lib/business";
import { parseBRL } from "@/lib/store";
import { notify } from "@/lib/notify";

const inputCls = "w-full rounded-xl bg-muted/40 border border-border px-3 py-2.5 text-sm outline-none focus:border-primary font-mono";

export function BusinessExpenseForm({ companyId, suppliers, onSaved }: { companyId: string; suppliers: BusinessSupplier[]; onSaved: () => void | Promise<void> }) {
  const [form, setForm] = useState({ name: "", amount: "", expenseDate: todayISO(), kind: "cost" as BusinessExpenseKind, supplierId: "", notes: "" });
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const amount = parseBRL(form.amount) || 0;
    if (!form.name.trim() || amount <= 0 || !form.expenseDate) return notify("Informe nome, valor e data da saída.");
    setBusy(true);
    try {
      const { error } = await supabase.from("business_expenses").insert({ company_id: companyId, name: form.name.trim(), amount, expense_date: form.expenseDate, kind: form.kind, supplier_id: form.supplierId || null, notes: form.notes.trim() || null });
      if (error) throw error;
      notify(form.kind === "cost" ? "Custo registrado." : "Investimento registrado.");
      setForm({ name: "", amount: "", expenseDate: form.expenseDate, kind: form.kind, supplierId: "", notes: "" });
      await onSaved();
    } catch (error) { notify(error instanceof Error ? error.message : "Não foi possível registrar a saída."); }
    finally { setBusy(false); }
  }
  return <GlassCard><SectionTitle title="Nova saída" subtitle="classifique para entender onde o dinheiro está indo" />
    <form onSubmit={submit} className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
      <label className="xl:col-span-2"><span className="field-label">Nome</span><input aria-label="Nome da saída" value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} placeholder="Ex: aluguel, embalagens, equipamento" className={inputCls} /></label>
      <label><span className="field-label">Valor</span><input aria-label="Valor da saída" inputMode="decimal" value={form.amount} onChange={event => setForm({ ...form, amount: event.target.value })} placeholder="0,00" className={inputCls} /></label>
      <label><span className="field-label">Data</span><AppDatePicker aria-label="Data da saída" value={form.expenseDate} onChange={event => setForm({ ...form, expenseDate: event.target.value })} className={inputCls} /></label>
      <label><span className="field-label">Classificação</span><AppSelect aria-label="Classificação da saída" value={form.kind} onChange={event => setForm({ ...form, kind: event.target.value as BusinessExpenseKind })} className={inputCls}><option value="cost">Custo</option><option value="investment">Investimento</option></AppSelect></label>
      <label><span className="field-label">Fornecedor</span><AppSelect aria-label="Fornecedor da saída" value={form.supplierId} onChange={event => setForm({ ...form, supplierId: event.target.value })} className={inputCls}><option value="">Não informar</option>{suppliers.map(supplier => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}</AppSelect></label>
      <label className="md:col-span-2 xl:col-span-5"><span className="field-label">Observações</span><input aria-label="Observações da saída" value={form.notes} onChange={event => setForm({ ...form, notes: event.target.value })} placeholder="Detalhes opcionais" className={inputCls} /></label>
      <div className="flex items-end"><Button type="submit" disabled={busy} className="w-full"><Plus />{busy ? "Salvando…" : "Adicionar saída"}</Button></div>
    </form>
  </GlassCard>;
}
