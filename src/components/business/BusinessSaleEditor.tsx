import { useState } from "react";
import { AppDatePicker } from "@/components/AppDatePicker";
import { AppSelect } from "@/components/AppSelect";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { BUSINESS_PAYMENT_LABELS, businessSaleTotal, redistributePendingSale, saleEditSnapshot, type BusinessClient, type BusinessPaymentMethod, type BusinessSale, type BusinessSaleItem, type BusinessSaleInstallment } from "@/lib/business";
import { formatBRL, parseBRL } from "@/lib/store";
import { notify } from "@/lib/notify";

const inputCls = "w-full rounded-xl border border-border bg-muted/40 px-3 py-2.5 text-sm font-mono outline-none focus:border-primary disabled:opacity-60";
const money = (value: number) => value.toFixed(2).replace(".", ",");

export function BusinessSaleEditor({ sale, clients, items, installments, onClose, onSaved }: {
  sale: BusinessSale; clients: BusinessClient[]; items: BusinessSaleItem[]; installments: BusinessSaleInstallment[];
  onClose: () => void; onSaved: () => Promise<void>;
}) {
  const [expected] = useState(() => saleEditSnapshot(sale, items, installments));
  const [clientId, setClientId] = useState(sale.clientId);
  const [date, setDate] = useState(sale.saleDate);
  const [method, setMethod] = useState<BusinessPaymentMethod>(sale.paymentMethod);
  const [notes, setNotes] = useState(sale.notes ?? "");
  const [lines, setLines] = useState(() => items.map(item => ({ ...item, quantityText: String(item.quantity), priceText: money(item.unitPrice) })));
  const [schedule, setSchedule] = useState(() => installments.map(item => ({ ...item, amountText: money(item.amount) })));
  const [busy, setBusy] = useState(false);
  const numeric = lines.map(item => ({ productId: item.productId, quantity: Number(item.quantityText.replace(",", ".")), unitPrice: parseBRL(item.priceText) }));
  const total = businessSaleTotal(numeric);
  const installmentTotal = schedule.reduce((sum, item) => sum + Math.round(parseBRL(item.amountText) * 100), 0) / 100;

  function distribute() {
    if (!Number.isFinite(total) || total <= 0) return notify("Revise os valores dos itens.");
    try {
      const amounts = redistributePendingSale(total, schedule);
      setSchedule(current => current.map((item, index) => ({ ...item, amountText: money(amounts[index] ?? item.amount) })));
    } catch (error) { notify(error instanceof Error ? error.message : "Não foi possível redistribuir."); }
  }
  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (!clientId || !date || numeric.some(item => !Number.isFinite(item.quantity) || !Number.isFinite(item.unitPrice) || item.quantity <= 0 || item.unitPrice < 0)) return notify("Revise cliente, data, quantidades e preços.");
    if (!Number.isFinite(total) || total <= 0 || schedule.some(item => !item.dueDate || !Number.isFinite(parseBRL(item.amountText)) || parseBRL(item.amountText) <= 0)) return notify("Revise os vencimentos. Cada parcela precisa ter valor maior que zero.");
    if (Math.round(total * 100) !== Math.round(installmentTotal * 100)) return notify("A soma das parcelas deve ser igual ao total da venda. Redistribua o saldo ou ajuste as parcelas pendentes.");
    setBusy(true);
    try {
      const { error } = await supabase.rpc("update_business_sale", { p_payload: {
        sale_id: sale.id, client_id: clientId, sale_date: date, payment_method: method, notes, expected,
        items: lines.map((item, index) => ({ id: item.id, quantity: numeric[index]?.quantity ?? 0, unit_price: numeric[index]?.unitPrice ?? 0 })),
        installments: schedule.map(item => ({ id: item.id, amount: parseBRL(item.amountText), due_date: item.dueDate })),
      } });
      if (error) throw error;
      await onSaved(); onClose(); notify("Venda atualizada com estoque e parcelas sincronizados.");
    } catch (error) { notify(error && typeof error === "object" && "message" in error ? String(error.message) : "Não foi possível editar a venda."); }
    finally { setBusy(false); }
  }

  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}><DialogContent className="max-w-3xl"><DialogHeader><DialogTitle>Editar venda</DialogTitle><DialogDescription>Edite os itens existentes e as parcelas pendentes. Recebimentos confirmados e custos históricos são preservados; mudanças de quantidade ajustam o estoque.</DialogDescription></DialogHeader>
    <form onSubmit={save} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label><span className="field-label">Cliente</span><AppSelect aria-label="Cliente da venda em edição" value={clientId} onChange={event => setClientId(event.target.value)}>{clients.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</AppSelect></label>
        <label><span className="field-label">Data da venda</span><AppDatePicker aria-label="Data da venda em edição" value={date} onChange={event => setDate(event.target.value)} /></label>
        <label><span className="field-label">Pagamento</span><AppSelect aria-label="Pagamento da venda em edição" value={method} onChange={event => setMethod(event.target.value as BusinessPaymentMethod)}>{Object.entries(BUSINESS_PAYMENT_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</AppSelect></label>
        <label><span className="field-label">Observações</span><input aria-label="Observações da venda em edição" value={notes} onChange={event => setNotes(event.target.value)} className={inputCls} /></label>
      </div>
      <h3 className="font-semibold">Itens da venda</h3>
      {lines.map((item, index) => <div key={item.id} className="grid gap-2 rounded-xl border border-border p-3 sm:grid-cols-[minmax(0,1fr)_110px_140px]"><p className="self-center text-sm font-semibold">{item.productName}</p><label><span className="field-label">Quantidade</span><input aria-label={`Quantidade em edição do item ${index + 1}`} inputMode="decimal" value={item.quantityText} onChange={event => setLines(current => current.map(line => line.id === item.id ? { ...line, quantityText: event.target.value } : line))} className={inputCls} /></label><label><span className="field-label">Preço unitário</span><input aria-label={`Preço em edição do item ${index + 1}`} inputMode="decimal" value={item.priceText} onChange={event => setLines(current => current.map(line => line.id === item.id ? { ...line, priceText: event.target.value } : line))} className={inputCls} /></label></div>)}
      <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">Parcelas · {schedule.length}</h3><Button type="button" variant="outline" size="sm" onClick={distribute}>Redistribuir saldo nas pendentes</Button></div>
      {schedule.map(item => <div key={item.id} className="grid gap-2 rounded-xl border border-border p-3 sm:grid-cols-[minmax(0,1fr)_140px_180px]"><p className="self-center text-sm">Parcela {item.number}{item.received && <span className="block text-xs text-primary">Recebida · valor e data preservados</span>}</p><label><span className="field-label">Valor</span><input aria-label={`Valor em edição da parcela ${item.number}`} disabled={item.received} inputMode="decimal" value={item.amountText} onChange={event => setSchedule(current => current.map(row => row.id === item.id ? { ...row, amountText: event.target.value } : row))} className={inputCls} /></label><label><span className="field-label">Vencimento</span><AppDatePicker aria-label={`Vencimento em edição da parcela ${item.number}`} disabled={item.received} value={item.dueDate} onChange={event => setSchedule(current => current.map(row => row.id === item.id ? { ...row, dueDate: event.target.value } : row))} /></label></div>)}
      <p className="rounded-xl bg-primary/10 p-3 text-sm font-semibold">Total da venda: {formatBRL(total)} · Parcelas: {formatBRL(installmentTotal)}</p>
      <div className="flex gap-2"><Button type="button" variant="outline" onClick={onClose}>Cancelar</Button><Button type="submit" disabled={busy} className="flex-1">{busy ? "Salvando…" : "Salvar venda"}</Button></div>
    </form>
  </DialogContent></Dialog>;
}