import { useState } from "react";
import { Package, Pencil } from "lucide-react";
import { GlassCard, SectionTitle } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { type BusinessProduct } from "@/lib/business";
import { type BusinessDashboardData } from "@/lib/business-data";
import { formatBRL } from "@/lib/store";
import { notify } from "@/lib/notify";

export function BusinessInventory({ companyId, products, onSaved }: { companyId: string; products: BusinessProduct[]; onSaved: () => void | Promise<void> }) {
  const [editing, setEditing] = useState<BusinessProduct | null>(null);
  const [quantity, setQuantity] = useState("");
  const [busy, setBusy] = useState(false);
  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!editing || busy) return;
    const value = Number(quantity.replace(",", "."));
    if (!quantity.trim() || !Number.isFinite(value) || value < 0 || value >= 1e12) return notify("Informe uma quantidade válida, igual ou maior que zero.");
    setBusy(true);
    try {
      let query = supabase.from("business_products").update({ stock_quantity: value }).eq("id", editing.id).eq("company_id", companyId);
      query = editing.stockQuantity === null ? query.is("stock_quantity", null) : query.eq("stock_quantity", editing.stockQuantity);
      const { data, error } = await query.select("id");
      if (error) throw error;
      if (!data.length) { await onSaved(); setEditing(null); return notify("O estoque mudou durante a edição. Confira o saldo atualizado e tente novamente."); }
      setEditing(null); await onSaved(); notify("Estoque atualizado.");
    } catch { notify("Não foi possível atualizar o estoque."); }
    finally { setBusy(false); }
  }
  return <GlassCard>
    <SectionTitle title="Controle de estoque" subtitle={`${products.filter(product => product.active && (product.stockQuantity ?? 0) > 0).length} produtos disponíveis · saldo atual, independente do mês do painel`} />
    <p className="mb-4 text-xs leading-relaxed text-muted-foreground">Informe o saldo inicial e ajuste as reposições pelo saldo total disponível. Cada venda reduz a quantidade automaticamente. Este controle não gera gastos nem compras de mercadoria.</p>
    {!products.length ? <p className="py-4 text-sm text-muted-foreground">Cadastre produtos em Cadastros para começar.</p> : <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{products.map(product => <div key={product.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl border border-border bg-muted/20 p-3">
      <div className="min-w-0"><p className="flex items-center gap-2 font-semibold"><Package className="size-4 shrink-0 text-primary" /><span className="truncate">{product.name}</span></p><p className={`mt-1 text-sm font-mono ${(product.stockQuantity ?? 0) > 0 ? "text-primary" : "text-muted-foreground"}`}>{product.stockQuantity === null ? "Estoque não informado" : `${product.stockQuantity.toLocaleString("pt-BR")} ${product.unit} ${product.stockQuantity === 0 ? "· Sem estoque" : "em estoque"}`}{!product.active && " · Inativo"}</p></div>
      <Button type="button" variant="ghost" size="icon" aria-label={`Ajustar estoque de ${product.name}`} onClick={() => { setEditing(product); setQuantity(product.stockQuantity === null ? "" : String(product.stockQuantity)); }}><Pencil /></Button>
    </div>)}</div>}
    <Dialog open={!!editing} onOpenChange={open => { if (!open) setEditing(null); }}><DialogContent><DialogHeader><DialogTitle>Ajustar estoque</DialogTitle><DialogDescription>Informe o saldo total disponível de {editing?.name}, incluindo reposições. Vendas já registradas não serão descontadas novamente.</DialogDescription></DialogHeader><form onSubmit={save} className="space-y-4"><label className="block"><span className="field-label">Quantidade disponível ({editing?.unit})</span><input aria-label="Quantidade disponível em estoque" inputMode="decimal" value={quantity} onChange={event => setQuantity(event.target.value)} className="w-full rounded-xl border border-border bg-muted/40 px-3 py-2.5 font-mono outline-none focus:border-primary" /></label><Button type="submit" disabled={busy} className="w-full">{busy ? "Salvando…" : "Salvar estoque"}</Button></form></DialogContent></Dialog>
  </GlassCard>;
}

export function BusinessProductMargins({ margins }: { margins: BusinessDashboardData["margins"] }) {
  return <GlassCard><SectionTitle title="Margem de ganho por produto" subtitle="produtos vendidos no mês selecionado · margem bruta sobre o valor vendido" />
    <p className="mb-4 text-xs leading-relaxed text-muted-foreground">Ganho bruto = valor vendido − custo de compra dos itens. A margem usa o preço negociado e o custo salvo na venda; não desconta taxas, impostos ou outras despesas. Vendas antigas sem custo registrado não têm margem calculada.</p>
    {!margins.length ? <p className="py-4 text-center text-sm text-muted-foreground">Nenhum produto vendido neste mês.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[660px] text-sm"><thead><tr className="border-b border-border text-left text-xs text-muted-foreground"><th className="p-2">Produto</th><th className="p-2">Quantidade</th><th className="p-2">Vendido</th><th className="p-2">Custo conhecido</th><th className="p-2">Ganho bruto</th><th className="p-2">Margem</th></tr></thead><tbody>{margins.map(item => <tr key={item.productId} className="border-b border-border/50"><td className="p-2 font-semibold">{item.name}{item.missingCost > 0 && <p className="mt-1 text-xs font-normal text-muted-foreground">{item.missingCost} item(ns) sem custo · cálculo parcial</p>}</td><td className="p-2 font-mono">{item.quantity.toLocaleString("pt-BR")}</td><td className="p-2 font-mono">{formatBRL(item.revenue)}</td><td className="p-2 font-mono">{item.knownRevenue > 0 || item.missingCost === 0 ? formatBRL(item.cost) : "Não informado"}</td><td className={`p-2 font-mono font-bold ${item.gain < 0 ? "text-destructive" : "text-primary"}`}>{item.knownRevenue > 0 || item.missingCost === 0 ? formatBRL(item.gain) : "Não calculado"}</td><td className="p-2 font-mono font-bold">{item.percent === null ? "—" : `${item.percent.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`}</td></tr>)}</tbody></table></div>}
  </GlassCard>;
}