import { useState } from "react";
import { Check, ChevronDown, ChevronUp, ReceiptText, Pencil, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { appConfirm } from "@/lib/app-dialog";
import { GlassCard } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";
import { BUSINESS_PAYMENT_LABELS, formatBusinessDate, todayISO, type BusinessClient, type BusinessSale, type BusinessSaleInstallment, type BusinessSaleItem } from "@/lib/business";
import { formatBRL } from "@/lib/store";
import { BusinessSaleEditor } from "@/components/business/BusinessSaleEditor";
import { notify } from "@/lib/notify";

export function BusinessSalesList({ sales, clients, items, installments, month, onChanged }: {
  sales: BusinessSale[];
  clients: BusinessClient[];
  items: BusinessSaleItem[];
  installments: BusinessSaleInstallment[];
  month: string;
  onChanged: () => Promise<void>;
}) {
  const filtered = sales.filter(sale => sale.saleDate.startsWith(month));
  if (!filtered.length) return <GlassCard><p className="py-8 text-center font-mono text-sm text-muted-foreground">Nenhuma venda registrada no mês selecionado.</p></GlassCard>;
  return <div className="space-y-3">{filtered.map(sale => <SaleCard key={sale.id} sale={sale} client={clients.find(client => client.id === sale.clientId)} items={items.filter(item => item.saleId === sale.id)} installments={installments.filter(installment => installment.saleId === sale.id).sort((a, b) => a.number - b.number)} clients={clients} onChanged={onChanged} />)}</div>;
}

function SaleCard({ sale, client, clients, items, installments, onChanged }: { sale: BusinessSale; client?: BusinessClient; clients: BusinessClient[]; items: BusinessSaleItem[]; installments: BusinessSaleInstallment[]; onChanged: () => Promise<void> }) {
  const [open, setOpen] = useState(true);
  const [editing, setEditing] = useState(false);
  const received = installments.filter(installment => installment.received).reduce((sum, installment) => sum + installment.amount, 0);
  async function toggle(installment: BusinessSaleInstallment) {
    if (!installment.received && !await appConfirm(`Confirmar o recebimento da parcela ${installment.number}, no valor de ${formatBRL(installment.amount)}?`)) return;
    const { error } = await supabase.from("business_sale_installments").update({ received: !installment.received, received_date: installment.received ? null : todayISO() }).eq("id", installment.id);
    if (error) return notify("Não foi possível atualizar o recebimento.");
    notify(installment.received ? "Recebimento desmarcado." : "Recebimento confirmado na empresa."); await onChanged();
  }
  async function remove() {
    if (!await appConfirm(`Apagar a venda de ${formatBRL(sale.totalAmount)} de ${client?.name ?? "cliente"}? Itens e parcelas também serão removidos.`)) return;
    const { error } = await supabase.from("business_sales").delete().eq("id", sale.id);
    if (error) return notify("Não foi possível apagar a venda.");
    notify("Venda apagada."); await onChanged();
  }
  return <GlassCard className="p-3.5 sm:p-4">
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
      <div className="flex min-w-0 items-start gap-3"><div className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/12 text-primary"><ReceiptText className="size-5" /></div><div className="min-w-0"><h3 className="truncate font-semibold">{client?.name ?? "Cliente removido"}</h3><p className="font-mono text-[11px] text-muted-foreground">{client?.cpf ?? "CPF não disponível"} · {formatBusinessDate(sale.saleDate)}</p><p className="mt-1 text-xs text-muted-foreground">{BUSINESS_PAYMENT_LABELS[sale.paymentMethod]} · {items.length} {items.length === 1 ? "item" : "itens"}</p></div></div>
      <div className="text-right"><p className="font-bold text-primary">{formatBRL(sale.totalAmount)}</p><p className="mt-1 font-mono text-[10px] text-muted-foreground">{formatBRL(received)} recebidos</p><div className="mt-1 flex justify-end"><Button type="button" size="icon" variant="ghost" aria-label={open ? "Recolher venda" : "Expandir venda"} onClick={() => setOpen(!open)}>{open ? <ChevronUp /> : <ChevronDown />}</Button><Button type="button" size="icon" variant="ghost" aria-label="Editar venda" onClick={() => setEditing(true)}><Pencil /></Button><Button type="button" size="icon" variant="ghost" aria-label="Apagar venda" onClick={remove}><Trash2 className="text-destructive" /></Button></div></div>
    </div>
    {sale.notes && <p className="mt-3 rounded-lg bg-muted/30 p-2 text-xs text-muted-foreground">{sale.notes}</p>}
    {open && <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
      <div><p className="field-label">Itens e preços praticados</p><ul className="space-y-1.5">{items.map(item => <li key={item.id} className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2 text-xs"><span className="min-w-0 truncate">{item.quantity} × {item.productName}<span className="block font-mono text-[10px] text-muted-foreground">{formatBRL(item.unitPrice)} cada</span></span><strong className="shrink-0 font-mono">{formatBRL(item.quantity * item.unitPrice)}</strong></li>)}</ul></div>
      <div><p className="field-label">Roadmap de recebimento</p><div className="grid gap-2 sm:grid-cols-2">{installments.map(installment => <button key={installment.id} type="button" role="checkbox" aria-checked={installment.received} aria-label={`Receber parcela ${installment.number} da venda`} onClick={() => toggle(installment)} className={`flex items-center gap-2 rounded-xl border p-2.5 text-left transition ${installment.received ? "border-primary/35 bg-primary/10" : installment.dueDate < todayISO() ? "border-destructive/40 bg-destructive/5" : "border-border hover:border-primary/40"}`}><span className={`grid size-5 shrink-0 place-items-center rounded-md border ${installment.received ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>{installment.received && <Check className="size-3.5" />}</span><span className="min-w-0 flex-1"><span className="block font-mono text-[10px] text-muted-foreground">{installment.number}/{installments.length} · {formatBusinessDate(installment.dueDate)}</span><strong className="text-xs">{formatBRL(installment.amount)}</strong></span>{!installment.received && installment.dueDate < todayISO() && <span className="font-mono text-[9px] font-bold text-destructive">ATRASADA</span>}</button>)}</div></div>
    </div>}
    {editing && <BusinessSaleEditor sale={sale} clients={clients} items={items} installments={installments} onClose={() => setEditing(false)} onSaved={onChanged} />}
  </GlassCard>;
}
