import { useState } from "react";
import { Check, ChevronDown, ChevronUp, PackageOpen, Pencil, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { appConfirm } from "@/lib/app-dialog";
import { GlassCard } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";
import { PurchaseInstallmentEditor } from "@/components/business/PurchaseInstallmentEditor";
import { formatBusinessDate, todayISO, type BusinessPurchase, type BusinessPurchaseInstallment, type BusinessSupplier } from "@/lib/business";
import { formatBRL } from "@/lib/store";
import { notify } from "@/lib/notify";

export function BusinessPurchasesList({ purchases, suppliers, installments, month, onChanged }: {
  purchases: BusinessPurchase[];
  suppliers: BusinessSupplier[];
  installments: BusinessPurchaseInstallment[];
  month: string;
  onChanged: () => Promise<void>;
}) {
  const filtered = purchases.filter(purchase => purchase.purchaseDate.startsWith(month));
  if (!filtered.length) return <GlassCard><p className="py-8 text-center font-mono text-sm text-muted-foreground">Nenhuma compra de mercadoria no mês selecionado.</p></GlassCard>;
  return <div className="space-y-3">{filtered.map(purchase => <PurchaseCard key={purchase.id} purchase={purchase} supplier={suppliers.find(item => item.id === purchase.supplierId)} installments={installments.filter(item => item.purchaseId === purchase.id).sort((a, b) => a.number - b.number)} onChanged={onChanged} />)}</div>;
}

function PurchaseCard({ purchase, supplier, installments, onChanged }: { purchase: BusinessPurchase; supplier?: BusinessSupplier; installments: BusinessPurchaseInstallment[]; onChanged: () => Promise<void> }) {
  const [open, setOpen] = useState(true);
  const [editing, setEditing] = useState<BusinessPurchaseInstallment | null>(null);
  const paid = installments.filter(installment => installment.paid).reduce((sum, installment) => sum + installment.amount, 0);
  async function toggle(installment: BusinessPurchaseInstallment) {
    if (!installment.paid && !await appConfirm(`Confirmar o pagamento da parcela ${installment.number} de ${formatBRL(installment.amount)}? Este controle não altera seu banco pessoal.`)) return;
    const { error } = await supabase.from("business_purchase_installments").update({ paid: !installment.paid, paid_date: installment.paid ? null : todayISO() }).eq("id", installment.id);
    if (error) return notify("Não foi possível atualizar a parcela.");
    notify(installment.paid ? "Pagamento desmarcado." : "Parcela da mercadoria marcada como paga."); await onChanged();
  }
  async function saveEdit(patch: { amount: number; dueDate: string }) {
    if (!editing) return false;
    const { error } = await supabase.rpc("update_business_purchase_installment", { p_installment_id: editing.id, p_amount: patch.amount, p_due_date: patch.dueDate });
    if (error) { notify(error.message); return false; }
    notify("Parcela e total da compra atualizados."); await onChanged(); return true;
  }
  async function remove() {
    if (!await appConfirm(`Apagar a compra de ${formatBRL(purchase.totalAmount)} do fornecedor ${supplier?.name ?? "removido"}? Todas as parcelas serão removidas.`)) return;
    const { error } = await supabase.from("business_purchases").delete().eq("id", purchase.id);
    if (error) return notify("Não foi possível apagar a compra.");
    notify("Compra de mercadoria apagada."); await onChanged();
  }
  return <GlassCard className="p-3.5 sm:p-4">
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3"><div className="flex min-w-0 items-start gap-3"><div className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/12 text-primary"><PackageOpen className="size-5" /></div><div className="min-w-0"><h3 className="truncate font-semibold">{supplier?.name ?? "Fornecedor removido"}</h3><p className="text-xs text-muted-foreground">{supplier?.productName ?? "Mercadoria"}</p><p className="mt-1 font-mono text-[10px] text-muted-foreground">Compra em {formatBusinessDate(purchase.purchaseDate)}</p></div></div><div className="text-right"><p className="font-bold">{formatBRL(purchase.totalAmount)}</p><p className="mt-1 font-mono text-[10px] text-muted-foreground">{formatBRL(paid)} pagos</p><div className="mt-1 flex justify-end"><Button type="button" size="icon" variant="ghost" aria-label={open ? "Recolher compra" : "Expandir compra"} onClick={() => setOpen(!open)}>{open ? <ChevronUp /> : <ChevronDown />}</Button><Button type="button" size="icon" variant="ghost" aria-label="Apagar compra de mercadoria" onClick={remove}><Trash2 className="text-destructive" /></Button></div></div></div>
    {purchase.notes && <p className="mt-3 rounded-lg bg-muted/30 p-2 text-xs text-muted-foreground">{purchase.notes}</p>}
    {open && <div className="mt-4"><p className="field-label">Roadmap de pagamento · edite valor ou data quando negociar</p><div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">{installments.map(installment => <div key={installment.id} className={`flex items-center gap-2 rounded-xl border p-2.5 ${installment.paid ? "border-primary/35 bg-primary/10" : installment.dueDate < todayISO() ? "border-destructive/40 bg-destructive/5" : "border-border"}`}><button type="button" role="checkbox" aria-checked={installment.paid} aria-label={`Pagar parcela ${installment.number} da mercadoria`} onClick={() => toggle(installment)} className={`grid size-6 shrink-0 place-items-center rounded-md border ${installment.paid ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>{installment.paid && <Check className="size-4" />}</button><div className="min-w-0 flex-1"><p className="font-mono text-[10px] text-muted-foreground">{installment.number}/{installments.length} · {formatBusinessDate(installment.dueDate)}</p><p className="text-sm font-semibold">{formatBRL(installment.amount)}</p></div><Button type="button" size="icon" variant="ghost" aria-label={`Editar parcela ${installment.number} da mercadoria`} onClick={() => setEditing(installment)}><Pencil /></Button></div>)}</div></div>}
    <PurchaseInstallmentEditor installment={editing} onClose={() => setEditing(null)} onSave={saveEdit} />
  </GlassCard>;
}
