import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { AppDatePicker } from "@/components/AppDatePicker";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { BusinessPurchaseInstallment } from "@/lib/business";
import { parseBRL } from "@/lib/store";

const inputCls = "w-full rounded-xl bg-muted/40 border border-border px-3 py-2.5 text-sm outline-none focus:border-primary font-mono";

export function PurchaseInstallmentEditor({ installment, onClose, onSave }: {
  installment: BusinessPurchaseInstallment | null;
  onClose: () => void;
  onSave: (patch: { amount: number; dueDate: string }) => Promise<boolean>;
}) {
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setAmount(installment ? installment.amount.toFixed(2).replace(".", ",") : "");
    setDueDate(installment?.dueDate ?? "");
  }, [installment]);
  return <Dialog open={!!installment} onOpenChange={open => { if (!open && !busy) onClose(); }}>
    <DialogContent>
      <DialogHeader><DialogTitle>Editar parcela da mercadoria</DialogTitle><DialogDescription>O total da compra será recalculado pela soma das parcelas.</DialogDescription></DialogHeader>
      {installment && <form className="space-y-3" onSubmit={async event => {
        event.preventDefault();
        const value = parseBRL(amount) || 0;
        if (value <= 0 || !dueDate) return;
        setBusy(true);
        try { if (await onSave({ amount: value, dueDate })) onClose(); }
        finally { setBusy(false); }
      }}>
        <p className="text-sm font-mono text-muted-foreground">Parcela {installment.number}</p>
        <label className="block"><span className="field-label">Valor</span><input aria-label="Novo valor da parcela" inputMode="decimal" value={amount} onChange={event => setAmount(event.target.value)} className={inputCls} /></label>
        <label className="block"><span className="field-label">Vencimento</span><AppDatePicker aria-label="Novo vencimento da parcela" value={dueDate} onChange={event => setDueDate(event.target.value)} className={inputCls} /></label>
        <Button type="submit" disabled={busy} className="w-full"><Save />{busy ? "Salvando…" : "Salvar parcela"}</Button>
      </form>}
    </DialogContent>
  </Dialog>;
}
