import { useMemo, useState } from "react";
import { Plus, ShoppingBag, Trash2 } from "lucide-react";
import { AppDatePicker } from "@/components/AppDatePicker";
import { AppSelect } from "@/components/AppSelect";
import { StockProductSearch } from "@/components/business/StockProductSearch";
import { GlassCard, SectionTitle } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";
import { createBusinessSale } from "@/lib/business-data";
import { BUSINESS_PAYMENT_LABELS, buildBusinessInstallments, businessSaleTotal, todayISO, type BusinessClient, type BusinessPaymentMethod, type BusinessProduct } from "@/lib/business";
import { formatBRL, parseBRL } from "@/lib/store";
import { notify } from "@/lib/notify";

const inputCls = "w-full rounded-xl bg-muted/40 border border-border px-3 py-2.5 text-sm outline-none focus:border-primary font-mono";
interface Line { key: string; productId: string; quantity: string; unitPrice: string }

export function BusinessSaleForm({ companyId, clients, products, onSaved }: {
  companyId: string;
  clients: BusinessClient[];
  products: BusinessProduct[];
  onSaved: () => void | Promise<void>;
}) {
  const [clientId, setClientId] = useState("");
  const [saleDate, setSaleDate] = useState(todayISO());
  const [firstDueDate, setFirstDueDate] = useState(todayISO());
  const [paymentMethod, setPaymentMethod] = useState<BusinessPaymentMethod>("pix");
  const [installmentsTotal, setInstallmentsTotal] = useState("1");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<Line[]>([]);
  const [busy, setBusy] = useState(false);
  const activeProducts = products.filter(product => product.active && (product.stockQuantity ?? 0) > 0);
  const numericItems = useMemo(() => items.map(item => ({
    productId: item.productId,
    quantity: Number(item.quantity.replace(",", ".")) || 0,
    unitPrice: parseBRL(item.unitPrice) || 0,
  })), [items]);
  const total = businessSaleTotal(numericItems);
  const count = Math.max(1, Math.min(120, Number(installmentsTotal) || 1));
  const installments = useMemo(() => total > 0 ? buildBusinessInstallments(total, count, firstDueDate) : [], [total, count, firstDueDate]);

  function addItem() {
    if (!activeProducts.length) return notify("Informe o estoque de um produto ativo antes de criar a venda.");
    setItems(current => [...current, { key: crypto.randomUUID(), productId: "", quantity: "1", unitPrice: "" }]);
  }
  function updateItem(key: string, patch: Partial<Line>) {
    setItems(current => current.map(item => item.key === key ? { ...item, ...patch } : item));
  }
  function chooseProduct(key: string, productId: string) {
    const product = activeProducts.find(item => item.id === productId);
    updateItem(key, { productId, unitPrice: product ? product.price.toFixed(2).replace(".", ",") : "" });
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!clientId) return notify("Selecione o cliente da venda.");
    if (!items.length) return notify("Adicione pelo menos um produto.");
    if (numericItems.some(item => !item.productId || !Number.isFinite(item.quantity) || !Number.isFinite(item.unitPrice) || item.quantity <= 0 || item.unitPrice < 0)) return notify("Revise produto, quantidade e preço de cada item.");
    for (const product of activeProducts) {
      const requested = numericItems.filter(item => item.productId === product.id).reduce((sum, item) => sum + item.quantity, 0);
      if (requested > (product.stockQuantity ?? 0)) return notify(`Estoque insuficiente para ${product.name}: disponível ${product.stockQuantity} ${product.unit}.`);
    }
    if (total <= 0) return notify("A venda precisa ter valor maior que zero.");
    setBusy(true);
    try {
      await createBusinessSale(companyId, { clientId, saleDate, firstDueDate, paymentMethod, installmentsTotal: count, notes, items: numericItems });
      notify(`Venda de ${formatBRL(total)} registrada com ${count} ${count === 1 ? "parcela" : "parcelas"}.`);
      setItems([]); setNotes(""); setInstallmentsTotal("1");
      await onSaved();
    } catch (error) {
      notify(error && typeof error === "object" && "message" in error ? String(error.message) : "Não foi possível registrar a venda.");
    } finally { setBusy(false); }
  }

  return (
    <GlassCard>
      <SectionTitle title="Gerar venda" subtitle="produtos tabelados com preço ajustável nesta venda" />
      {!clients.length || !activeProducts.length ? (
        <div className="rounded-xl border border-border bg-muted/30 p-4 text-sm text-muted-foreground">
          Cadastre pelo menos um cliente e um produto ativo na seção <strong className="text-foreground">Cadastros</strong> e informe a quantidade disponível no cadastro ou em <strong className="text-foreground">Mercadorias → Controle de estoque</strong> antes de vender.
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
            <label className="xl:col-span-2"><span className="field-label">Cliente</span><AppSelect aria-label="Cliente da venda" value={clientId} onChange={event => setClientId(event.target.value)} className={inputCls}><option value="">Selecione</option>{clients.map(client => <option key={client.id} value={client.id}>{client.name} · {client.cpf ?? "sem CPF"}</option>)}</AppSelect></label>
            <label><span className="field-label">Data da venda</span><AppDatePicker aria-label="Data da venda" value={saleDate} onChange={event => { setSaleDate(event.target.value); setFirstDueDate(event.target.value); }} className={inputCls} /></label>
            <label><span className="field-label">Pagamento</span><AppSelect aria-label="Forma de pagamento" value={paymentMethod} onChange={event => setPaymentMethod(event.target.value as BusinessPaymentMethod)} className={inputCls}>{Object.entries(BUSINESS_PAYMENT_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</AppSelect></label>
            <label><span className="field-label">Parcelas</span><input aria-label="Quantidade de parcelas da venda" type="number" min={1} max={120} value={installmentsTotal} onChange={event => setInstallmentsTotal(event.target.value)} className={inputCls} /></label>
          </div>
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold">Itens da venda</h3>
            <Button type="button" variant="outline" size="sm" onClick={addItem}><Plus /> Adicionar item</Button>
          </div>
          {!items.length ? <button type="button" onClick={addItem} className="w-full rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground hover:border-primary hover:text-foreground"><ShoppingBag className="mx-auto mb-2 size-5" />Adicionar o primeiro produto</button> : (
            <div className="space-y-2">
              {items.map((item, index) => {
                const line = numericItems[index];
                return <div key={item.key} className="grid grid-cols-[minmax(0,1fr)_76px_112px_auto] items-end gap-2 rounded-xl border border-border p-2.5 max-sm:grid-cols-[minmax(0,1fr)_70px]">
                  <div className="min-w-0 max-sm:col-span-2"><span className="field-label">Produto {index + 1}</span><StockProductSearch products={products} selectedId={item.productId} label={`Produto ${index + 1}`} onSelect={id => chooseProduct(item.key, id)} /></div>
                  <label><span className="field-label">Qtd.</span><input aria-label={`Quantidade do item ${index + 1}`} inputMode="decimal" value={item.quantity} onChange={event => updateItem(item.key, { quantity: event.target.value })} className={inputCls} /></label>
                  <label><span className="field-label">Preço unitário</span><input aria-label={`Preço unitário do item ${index + 1}`} inputMode="decimal" value={item.unitPrice} onChange={event => updateItem(item.key, { unitPrice: event.target.value })} className={inputCls} /></label>
                  <div className="flex items-center gap-1 max-sm:col-span-2 max-sm:justify-end"><span className="mr-2 text-xs font-mono text-muted-foreground">{formatBRL((line?.quantity ?? 0) * (line?.unitPrice ?? 0))}</span><Button type="button" variant="ghost" size="icon" aria-label={`Remover item ${index + 1}`} onClick={() => setItems(current => current.filter(lineItem => lineItem.key !== item.key))}><Trash2 className="text-destructive" /></Button></div>
                </div>;
              })}
            </div>
          )}
          <div className="grid gap-3 md:grid-cols-[220px_1fr]">
            <label><span className="field-label">Primeiro vencimento</span><AppDatePicker aria-label="Primeiro vencimento da venda" value={firstDueDate} onChange={event => setFirstDueDate(event.target.value)} className={inputCls} /></label>
            <label><span className="field-label">Observações</span><input aria-label="Observações da venda" value={notes} onChange={event => setNotes(event.target.value)} placeholder="Pedido, entrega ou condição negociada" className={inputCls} /></label>
          </div>
          {installments.length > 0 && <div className="rounded-xl border border-primary/25 bg-primary/5 p-3"><div className="flex flex-wrap justify-between gap-2 text-sm"><strong>Total da venda: {formatBRL(total)}</strong><span className="font-mono text-xs text-muted-foreground">{count} × vencimentos mensais</span></div><div className="mt-2 flex max-h-24 flex-wrap gap-1.5 overflow-y-auto">{installments.map(installment => <span key={installment.number} className="rounded-md border border-border bg-background/40 px-2 py-1 font-mono text-[10px]">{installment.number}/{count} · {installment.dueDate.split("-").reverse().join("/")} · {formatBRL(installment.amount)}</span>)}</div></div>}
          <Button type="submit" disabled={busy} className="w-full glow-violet"><Plus />{busy ? "Registrando…" : `Registrar venda · ${formatBRL(total)}`}</Button>
        </form>
      )}
    </GlassCard>
  );
}
