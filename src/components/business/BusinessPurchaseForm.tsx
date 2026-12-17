import { useMemo, useState } from "react";
import { PackagePlus, Plus } from "lucide-react";
import { AppDatePicker } from "@/components/AppDatePicker";
import { AppSelect } from "@/components/AppSelect";
import { GlassCard, SectionTitle } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";
import { createBusinessPurchase } from "@/lib/business-data";
import { buildBusinessInstallments, todayISO, type BusinessSupplier } from "@/lib/business";
import { formatBRL, parseBRL } from "@/lib/store";
import { notify } from "@/lib/notify";

const inputCls = "w-full rounded-xl bg-muted/40 border border-border px-3 py-2.5 text-sm outline-none focus:border-primary font-mono";

export function BusinessPurchaseForm({ companyId, suppliers, onSaved }: { companyId: string; suppliers: BusinessSupplier[]; onSaved: () => void | Promise<void> }) {
  const [form, setForm] = useState({ supplierId: "", totalAmount: "", purchaseDate: todayISO(), firstDueDate: todayISO(), installmentsTotal: "1", notes: "" });
  const [busy, setBusy] = useState(false);
  const total = parseBRL(form.totalAmount) || 0;
  const count = Math.max(1, Math.min(120, Number(form.installmentsTotal) || 1));
  const installments = useMemo(() => total > 0 ? buildBusinessInstallments(total, count, form.firstDueDate) : [], [total, count, form.firstDueDate]);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!form.supplierId || total <= 0 || !form.purchaseDate || !form.firstDueDate) return notify("Selecione o fornecedor e preencha valor e datas.");
    setBusy(true);
    try {
      await createBusinessPurchase(companyId, { supplierId: form.supplierId, totalAmount: total, purchaseDate: form.purchaseDate, firstDueDate: form.firstDueDate, installmentsTotal: count, notes: form.notes });
      notify(`Compra de ${formatBRL(total)} registrada em ${count} ${count === 1 ? "parcela" : "parcelas"}.`);
      setForm({ ...form, totalAmount: "", installmentsTotal: "1", notes: "" });
      await onSaved();
    } catch (error) { notify(error instanceof Error ? error.message : "Não foi possível registrar a compra."); }
    finally { setBusy(false); }
  }
  return <GlassCard><SectionTitle title="Compra de mercadoria" subtitle="o total entra nos custos do mês da compra; as parcelas controlam os vencimentos" />
    {!suppliers.length ? <div className="rounded-xl border border-border bg-muted/30 p-4 text-sm text-muted-foreground">Cadastre um fornecedor na seção <strong className="text-foreground">Cadastros</strong> antes de registrar a mercadoria.</div> : <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
        <label className="xl:col-span-2"><span className="field-label">Fornecedor</span><AppSelect aria-label="Fornecedor da compra" value={form.supplierId} onChange={event => setForm({ ...form, supplierId: event.target.value })} className={inputCls}><option value="">Selecione</option>{suppliers.map(supplier => <option key={supplier.id} value={supplier.id}>{supplier.name} · {supplier.productName}</option>)}</AppSelect></label>
        <label><span className="field-label">Valor total</span><input aria-label="Valor total da mercadoria" inputMode="decimal" value={form.totalAmount} onChange={event => setForm({ ...form, totalAmount: event.target.value })} placeholder="0,00" className={inputCls} /></label>
        <label><span className="field-label">Data da compra</span><AppDatePicker aria-label="Data da compra de mercadoria" value={form.purchaseDate} onChange={event => setForm({ ...form, purchaseDate: event.target.value, firstDueDate: event.target.value })} className={inputCls} /></label>
        <label><span className="field-label">Parcelas</span><input aria-label="Quantidade de parcelas da compra" type="number" min={1} max={120} value={form.installmentsTotal} onChange={event => setForm({ ...form, installmentsTotal: event.target.value })} className={inputCls} /></label>
        <label><span className="field-label">Primeiro vencimento</span><AppDatePicker aria-label="Primeiro vencimento da compra" value={form.firstDueDate} onChange={event => setForm({ ...form, firstDueDate: event.target.value })} className={inputCls} /></label>
      </div>
      <label><span className="field-label">Observações</span><input aria-label="Observações da compra" value={form.notes} onChange={event => setForm({ ...form, notes: event.target.value })} placeholder="Produtos, quantidade ou condição negociada" className={inputCls} /></label>
      {installments.length > 0 && <div className="rounded-xl border border-primary/25 bg-primary/5 p-3"><p className="text-sm font-semibold">Prévia · {formatBRL(total)}</p><div className="mt-2 flex max-h-24 flex-wrap gap-1.5 overflow-y-auto">{installments.map(installment => <span key={installment.number} className="rounded-md border border-border px-2 py-1 font-mono text-[10px]">{installment.number}/{count} · {installment.dueDate.split("-").reverse().join("/")} · {formatBRL(installment.amount)}</span>)}</div></div>}
      <Button type="submit" disabled={busy} className="w-full"><PackagePlus />{busy ? "Registrando…" : "Registrar compra e parcelas"}<Plus className="hidden" /></Button>
    </form>}
  </GlassCard>;
}
