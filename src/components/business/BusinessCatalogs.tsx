import { useState } from "react";
import { Contact, Package, Pencil, Plus, Trash2, Truck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { appConfirm } from "@/lib/app-dialog";
import { AppSelect } from "@/components/AppSelect";
import { GlassCard, SectionTitle } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatCpf, isOptionalCpfValid, type BusinessClient, type BusinessProduct, type BusinessSupplier } from "@/lib/business";
import { formatBRL, parseBRL } from "@/lib/store";
import { notify } from "@/lib/notify";

const inputCls = "w-full rounded-xl bg-muted/40 border border-border px-3 py-2.5 text-sm outline-none focus:border-primary font-mono";
type Saved = () => void | Promise<void>;

export function BusinessCatalogs({ companyId, clients, suppliers, products, onSaved }: {
  companyId: string;
  clients: BusinessClient[];
  suppliers: BusinessSupplier[];
  products: BusinessProduct[];
  onSaved: Saved;
}) {
  return <div className="grid items-start gap-4 xl:grid-cols-3">
    <ProductCatalog companyId={companyId} products={products} onSaved={onSaved} />
    <ClientCatalog companyId={companyId} clients={clients} onSaved={onSaved} />
    <SupplierCatalog companyId={companyId} suppliers={suppliers} onSaved={onSaved} />
  </div>;
}

function ProductCatalog({ companyId, products, onSaved }: { companyId: string; products: BusinessProduct[]; onSaved: Saved }) {
  const blank = { name: "", price: "", purchasePrice: "", unit: "un", stockQuantity: "" };
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<BusinessProduct | null>(null);
  const [editForm, setEditForm] = useState(blank);
  const [busy, setBusy] = useState(false);
  async function create(event: React.FormEvent) {
    event.preventDefault();
    const price = parseBRL(form.price) || 0;
    const purchasePrice = form.purchasePrice.trim() ? parseBRL(form.purchasePrice) : null;
    const stockQuantity = form.stockQuantity.trim() ? Number(form.stockQuantity.replace(",", ".")) : null;
    if (stockQuantity !== null && (!Number.isFinite(stockQuantity) || stockQuantity < 0 || stockQuantity >= 1e12)) return notify("Informe uma quantidade de estoque válida, igual ou maior que zero.");
    if (!form.name.trim() || price <= 0) return notify("Informe o nome e um preço de venda maior que zero.");
    if (purchasePrice !== null && (!Number.isFinite(purchasePrice) || purchasePrice < 0)) return notify("Informe um preço de compra válido ou deixe o campo em branco.");
    setBusy(true);
    try {
      const { error } = await supabase.from("business_products").insert({ company_id: companyId, name: form.name.trim(), price, purchase_price: purchasePrice, stock_quantity: stockQuantity, unit: form.unit.trim() || "un" });
      if (error) throw error;
      setForm(blank); notify("Produto adicionado ao catálogo."); await onSaved();
    } catch (error) { notify(error instanceof Error ? error.message : "Não foi possível salvar o produto."); }
    finally { setBusy(false); }
  }
  async function toggle(product: BusinessProduct) {
    const { error } = await supabase.from("business_products").update({ active: !product.active }).eq("id", product.id);
    if (error) return notify("Não foi possível alterar a situação do produto.");
    await onSaved();
  }
  async function remove(product: BusinessProduct) {
    if (!await appConfirm(`Apagar o produto "${product.name}"? Produtos usados em vendas não podem ser apagados; nesse caso, desative-o.`)) return;
    const { error } = await supabase.from("business_products").delete().eq("id", product.id);
    if (error) return notify("Este produto já foi usado em uma venda. Desative-o para preservar o histórico.");
    notify("Produto apagado."); await onSaved();
  }
  async function saveEdit(event: React.FormEvent) {
    event.preventDefault();
    if (!editing) return;
    const price = parseBRL(editForm.price) || 0;
    const purchasePrice = editForm.purchasePrice.trim() ? parseBRL(editForm.purchasePrice) : null;
    if (!editForm.name.trim() || price <= 0) return notify("Revise o nome e o preço de venda.");
    if (purchasePrice !== null && (!Number.isFinite(purchasePrice) || purchasePrice < 0)) return notify("Informe um preço de compra válido ou deixe o campo em branco.");
    setBusy(true);
    try {
      const { error } = await supabase.from("business_products").update({ name: editForm.name.trim(), price, purchase_price: purchasePrice, unit: editForm.unit.trim() || "un" }).eq("id", editing.id);
      if (error) throw error;
      setEditing(null); notify("Produto atualizado. Vendas antigas continuam com o preço praticado na época."); await onSaved();
    } catch (error) { notify(error instanceof Error ? error.message : "Não foi possível editar o produto."); }
    finally { setBusy(false); }
  }
  const unitOptions = <><option value="un">un</option><option value="kg">kg</option><option value="cx">cx</option><option value="pct">pct</option><option value="serv">serv</option></>;
  return <GlassCard><SectionTitle title="Produtos" subtitle={`${products.length} cadastrados · preços de compra e venda`} />
    <form onSubmit={create} className="space-y-2 rounded-xl border border-border p-3">
      <label className="block"><span className="field-label">Nome do produto</span><input aria-label="Nome do novo produto" value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} className={inputCls} /></label>
      <div className="grid grid-cols-2 gap-2">
        <label><span className="field-label">Preço de compra (opcional)</span><input aria-label="Preço de compra do novo produto" inputMode="decimal" placeholder="0,00" value={form.purchasePrice} onChange={event => setForm({ ...form, purchasePrice: event.target.value })} className={inputCls} /></label>
        <label><span className="field-label">Preço de venda</span><input aria-label="Preço de venda do novo produto" inputMode="decimal" placeholder="0,00" value={form.price} onChange={event => setForm({ ...form, price: event.target.value })} className={inputCls} /></label>
      </div>
      <label className="block"><span className="field-label">Unidade</span><AppSelect aria-label="Unidade do novo produto" value={form.unit} onChange={event => setForm({ ...form, unit: event.target.value })} className={inputCls}>{unitOptions}</AppSelect></label>
      <label className="block"><span className="field-label">Quantidade inicial em estoque (opcional)</span><input aria-label="Quantidade em estoque do novo produto" inputMode="decimal" placeholder="Ex.: 10" value={form.stockQuantity} onChange={event => setForm({ ...form, stockQuantity: event.target.value })} className={inputCls} /></label>
      <p className="text-xs text-muted-foreground">Reposições e ajustes ficam em Mercadorias → Controle de estoque.</p>
      <Button type="submit" disabled={busy} className="w-full"><Plus />Adicionar produto</Button>
    </form>
    <div className="mt-3 max-h-[420px] space-y-2 overflow-y-auto">{!products.length ? <Empty text="Nenhum produto cadastrado." /> : products.map(product => <div key={product.id} className="rounded-xl border border-border p-3">
      <div className="flex items-start gap-2"><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{product.name}</p><p className="mt-1 font-mono text-xs text-primary">Venda: {formatBRL(product.price)} / {product.unit}</p><p className="mt-0.5 font-mono text-[11px] text-muted-foreground">Compra: {product.purchasePrice === null ? "não informado" : formatBRL(product.purchasePrice)}</p></div><span className={`rounded-md px-1.5 py-0.5 font-mono text-[9px] ${product.active ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>{product.active ? "ativo" : "inativo"}</span></div>
      <div className="mt-2 flex justify-end gap-1"><Button type="button" size="sm" variant="ghost" onClick={() => toggle(product)}>{product.active ? "Desativar" : "Ativar"}</Button><Button type="button" size="icon" variant="ghost" aria-label={`Editar ${product.name}`} onClick={() => { setEditing(product); setEditForm({ name: product.name, price: product.price.toFixed(2).replace(".", ","), purchasePrice: product.purchasePrice?.toFixed(2).replace(".", ",") ?? "", unit: product.unit, stockQuantity: "" }); }}><Pencil /></Button><Button type="button" size="icon" variant="ghost" aria-label={`Apagar ${product.name}`} onClick={() => remove(product)}><Trash2 className="text-destructive" /></Button></div>
    </div>)}</div>
    <Dialog open={!!editing} onOpenChange={open => { if (!open) setEditing(null); }}><DialogContent><DialogHeader><DialogTitle>Editar produto</DialogTitle><DialogDescription>O novo preço de venda vale para as próximas vendas.</DialogDescription></DialogHeader><form onSubmit={saveEdit} className="space-y-3"><label className="block"><span className="field-label">Nome</span><input aria-label="Nome do produto em edição" value={editForm.name} onChange={event => setEditForm({ ...editForm, name: event.target.value })} className={inputCls} /></label><label className="block"><span className="field-label">Preço de compra (opcional)</span><input aria-label="Preço de compra do produto em edição" inputMode="decimal" placeholder="0,00" value={editForm.purchasePrice} onChange={event => setEditForm({ ...editForm, purchasePrice: event.target.value })} className={inputCls} /></label><label className="block"><span className="field-label">Preço de venda</span><input aria-label="Preço de venda do produto em edição" inputMode="decimal" value={editForm.price} onChange={event => setEditForm({ ...editForm, price: event.target.value })} className={inputCls} /></label><label className="block"><span className="field-label">Unidade</span><AppSelect aria-label="Unidade do produto em edição" value={editForm.unit} onChange={event => setEditForm({ ...editForm, unit: event.target.value })} className={inputCls}>{unitOptions}</AppSelect></label><Button type="submit" disabled={busy} className="w-full">Salvar produto</Button></form></DialogContent></Dialog>
  </GlassCard>;
}

function ClientCatalog({ companyId, clients, onSaved }: { companyId: string; clients: BusinessClient[]; onSaved: Saved }) {
  const blank = { name: "", cpf: "", contact: "" };
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<BusinessClient | null>(null);
  const [editForm, setEditForm] = useState(blank);
  const [busy, setBusy] = useState(false);
  async function save(event: React.FormEvent, edit = false) {
    event.preventDefault();
    const current = edit ? editForm : form;
    if (!current.name.trim()) return notify("Informe o nome do cliente.");
    if (!isOptionalCpfValid(current.cpf)) return notify("Informe um CPF válido ou deixe o campo em branco.");
    setBusy(true);
    try {
      const payload = { name: current.name.trim(), cpf: current.cpf.trim() ? formatCpf(current.cpf) : null, contact: current.contact.trim() || null };
      const { error } = edit && editing ? await supabase.from("business_clients").update(payload).eq("id", editing.id) : await supabase.from("business_clients").insert({ ...payload, company_id: companyId });
      if (error) throw error;
      if (edit) setEditing(null); else setForm(blank);
      notify(edit ? "Cliente atualizado." : "Cliente cadastrado."); await onSaved();
    } catch (error) { notify(error instanceof Error ? error.message : "Não foi possível salvar o cliente."); }
    finally { setBusy(false); }
  }
  async function remove(client: BusinessClient) {
    if (!await appConfirm(`Apagar o cliente "${client.name}"? Clientes com vendas precisam ser mantidos no histórico.`)) return;
    const { error } = await supabase.from("business_clients").delete().eq("id", client.id);
    if (error) return notify("Este cliente possui vendas e não pode ser apagado.");
    notify("Cliente apagado."); await onSaved();
  }
  const fields = (current: typeof blank, setCurrent: (value: typeof blank) => void, prefix: string) => <>
    <label className="block"><span className="field-label">Nome</span><input aria-label={`${prefix} nome`} value={current.name} onChange={event => setCurrent({ ...current, name: event.target.value })} className={inputCls} /></label>
    <label className="block"><span className="field-label">CPF (opcional)</span><input aria-label={`${prefix} CPF`} inputMode="numeric" placeholder="000.000.000-00" value={current.cpf} onChange={event => setCurrent({ ...current, cpf: formatCpf(event.target.value) })} className={inputCls} /></label>
    <label className="block"><span className="field-label">Contato (opcional)</span><input aria-label={`${prefix} contato`} placeholder="Telefone ou e-mail" value={current.contact} onChange={event => setCurrent({ ...current, contact: event.target.value })} className={inputCls} /></label>
  </>;
  return <GlassCard><SectionTitle title="Clientes" subtitle={`${clients.length} cadastrados · CPF e contato opcionais`} />
    <form onSubmit={event => save(event)} className="space-y-2 rounded-xl border border-border p-3">{fields(form, setForm, "Novo cliente")}<Button type="submit" disabled={busy} className="w-full"><Plus />Cadastrar cliente</Button></form>
    <div className="mt-3 max-h-[420px] space-y-2 overflow-y-auto">{!clients.length ? <Empty text="Nenhum cliente cadastrado." /> : clients.map(client => <div key={client.id} className="rounded-xl border border-border p-3"><div className="flex items-start gap-2"><Contact className="mt-0.5 size-4 shrink-0 text-primary" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{client.name}</p><p className="font-mono text-[11px] text-muted-foreground">{client.cpf ?? "CPF não informado"}</p>{client.contact && <p className="truncate text-xs text-muted-foreground">{client.contact}</p>}</div><div className="flex"><Button type="button" size="icon" variant="ghost" aria-label={`Editar cliente ${client.name}`} onClick={() => { setEditing(client); setEditForm({ name: client.name, cpf: client.cpf ?? "", contact: client.contact ?? "" }); }}><Pencil /></Button><Button type="button" size="icon" variant="ghost" aria-label={`Apagar cliente ${client.name}`} onClick={() => remove(client)}><Trash2 className="text-destructive" /></Button></div></div></div>)}</div>
    <Dialog open={!!editing} onOpenChange={open => { if (!open) setEditing(null); }}><DialogContent><DialogHeader><DialogTitle>Editar cliente</DialogTitle><DialogDescription>Atualize os dados usados nas próximas vendas.</DialogDescription></DialogHeader><form onSubmit={event => save(event, true)} className="space-y-3">{fields(editForm, setEditForm, "Editar cliente")}<Button type="submit" disabled={busy} className="w-full">Salvar cliente</Button></form></DialogContent></Dialog>
  </GlassCard>;
}

function SupplierCatalog({ companyId, suppliers, onSaved }: { companyId: string; suppliers: BusinessSupplier[]; onSaved: Saved }) {
  const blank = { name: "", contact: "", productName: "", notes: "" };
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<BusinessSupplier | null>(null);
  const [editForm, setEditForm] = useState(blank);
  const [busy, setBusy] = useState(false);
  async function save(event: React.FormEvent, edit = false) {
    event.preventDefault();
    const current = edit ? editForm : form;
    if (!current.name.trim() || !current.contact.trim() || !current.productName.trim()) return notify("Preencha nome, contato e produto fornecido.");
    setBusy(true);
    try {
      const payload = { name: current.name.trim(), contact: current.contact.trim(), product_name: current.productName.trim(), notes: current.notes.trim() || null };
      const { error } = edit && editing ? await supabase.from("business_suppliers").update(payload).eq("id", editing.id) : await supabase.from("business_suppliers").insert({ ...payload, company_id: companyId });
      if (error) throw error;
      if (edit) setEditing(null); else setForm(blank);
      notify(edit ? "Fornecedor atualizado." : "Fornecedor cadastrado."); await onSaved();
    } catch (error) { notify(error instanceof Error ? error.message : "Não foi possível salvar o fornecedor."); }
    finally { setBusy(false); }
  }
  async function remove(supplier: BusinessSupplier) {
    if (!await appConfirm(`Apagar o fornecedor "${supplier.name}"? Fornecedores com compras precisam ser mantidos no histórico.`)) return;
    const { error } = await supabase.from("business_suppliers").delete().eq("id", supplier.id);
    if (error) return notify("Este fornecedor possui compras e não pode ser apagado.");
    notify("Fornecedor apagado."); await onSaved();
  }
  const fields = (current: typeof blank, setCurrent: (value: typeof blank) => void, prefix: string) => <>
    <label className="block"><span className="field-label">Nome</span><input aria-label={`${prefix} nome`} value={current.name} onChange={event => setCurrent({ ...current, name: event.target.value })} className={inputCls} /></label>
    <label className="block"><span className="field-label">Contato</span><input aria-label={`${prefix} contato`} placeholder="Telefone, e-mail ou responsável" value={current.contact} onChange={event => setCurrent({ ...current, contact: event.target.value })} className={inputCls} /></label>
    <label className="block"><span className="field-label">Produto que fornece</span><input aria-label={`${prefix} produto`} value={current.productName} onChange={event => setCurrent({ ...current, productName: event.target.value })} className={inputCls} /></label>
    <label className="block"><span className="field-label">Observações</span><input aria-label={`${prefix} observações`} value={current.notes} onChange={event => setCurrent({ ...current, notes: event.target.value })} className={inputCls} /></label>
  </>;
  return <GlassCard><SectionTitle title="Fornecedores" subtitle={`${suppliers.length} cadastrados · contato e produto`} />
    <form onSubmit={event => save(event)} className="space-y-2 rounded-xl border border-border p-3">{fields(form, setForm, "Novo fornecedor")}<Button type="submit" disabled={busy} className="w-full"><Plus />Cadastrar fornecedor</Button></form>
    <div className="mt-3 max-h-[420px] space-y-2 overflow-y-auto">{!suppliers.length ? <Empty text="Nenhum fornecedor cadastrado." /> : suppliers.map(supplier => <div key={supplier.id} className="rounded-xl border border-border p-3"><div className="flex items-start gap-2"><Truck className="mt-0.5 size-4 shrink-0 text-primary" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{supplier.name}</p><p className="text-xs text-muted-foreground">{supplier.productName}</p><p className="truncate font-mono text-[10px] text-muted-foreground">{supplier.contact}</p>{supplier.notes && <p className="mt-1 text-[11px] text-muted-foreground">{supplier.notes}</p>}</div><div className="flex"><Button type="button" size="icon" variant="ghost" aria-label={`Editar fornecedor ${supplier.name}`} onClick={() => { setEditing(supplier); setEditForm({ name: supplier.name, contact: supplier.contact, productName: supplier.productName, notes: supplier.notes ?? "" }); }}><Pencil /></Button><Button type="button" size="icon" variant="ghost" aria-label={`Apagar fornecedor ${supplier.name}`} onClick={() => remove(supplier)}><Trash2 className="text-destructive" /></Button></div></div></div>)}</div>
    <Dialog open={!!editing} onOpenChange={open => { if (!open) setEditing(null); }}><DialogContent><DialogHeader><DialogTitle>Editar fornecedor</DialogTitle><DialogDescription>Mantenha contato e produto fornecido atualizados.</DialogDescription></DialogHeader><form onSubmit={event => save(event, true)} className="space-y-3">{fields(editForm, setEditForm, "Editar fornecedor")}<Button type="submit" disabled={busy} className="w-full">Salvar fornecedor</Button></form></DialogContent></Dialog>
  </GlassCard>;
}

function Empty({ text }: { text: string }) {
  return <div className="rounded-xl border border-dashed border-border p-5 text-center font-mono text-xs text-muted-foreground"><Package className="mx-auto mb-2 size-5" />{text}</div>;
}
