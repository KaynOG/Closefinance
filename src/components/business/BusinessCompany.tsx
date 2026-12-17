import { useEffect, useState } from "react";
import { Building2, ImagePlus, KeyRound, Save, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { GlassCard, SectionTitle } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { businessLogoUrl, mapBusinessCompany, uploadBusinessLogo } from "@/lib/business-data";
import type { BusinessCompany } from "@/lib/business";
import { formatCode } from "@/lib/license";
import { notify } from "@/lib/notify";

const inputCls = "w-full rounded-xl bg-muted/40 border border-border px-3 py-2.5 text-sm outline-none focus:border-primary font-mono";

export function BusinessAccessCard({ userId, admin, onCreated }: { userId: string; admin: boolean; onCreated: (company: BusinessCompany) => void | Promise<void> }) {
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (admin && !name.trim()) return notify("Informe o nome da empresa.");
    if (!admin && code.replace(/[^A-Z0-9]/g, "").length < 16) return notify("Informe a chave de acesso completa da empresa.");
    setBusy(true);
    try {
      if (admin) {
        const { data, error } = await supabase.from("business_companies").insert({ user_id: userId, name: name.trim() }).select("*").single();
        if (error) throw error;
        const company = mapBusinessCompany(data as unknown as Record<string, unknown>);
        notify("Empresa criada e área Empreendedor habilitada."); await onCreated(company);
      } else {
        const { data, error } = await supabase.rpc("redeem_business_access_key", { _code: code.replace(/-/g, "") });
        if (error) throw error;
        const company = mapBusinessCompany(data as unknown as Record<string, unknown>);
        notify(`Empresa "${company.name}" desbloqueada.`); await onCreated(company);
      }
      setCode(""); setName("");
    } catch (error) { notify(error instanceof Error ? error.message : "Não foi possível habilitar a empresa."); }
    finally { setBusy(false); }
  }
  return <GlassCard className="mx-auto max-w-2xl overflow-hidden">
    <div className="mx-auto grid size-16 place-items-center rounded-2xl border border-primary/30 bg-primary/12 text-primary shadow-[var(--shadow-glow-violet)]">{admin ? <Building2 className="size-8" /> : <KeyRound className="size-8" />}</div>
    <div className="mt-5 text-center"><h2 className="text-2xl font-bold">{admin ? "Cadastre sua empresa" : "Desbloqueie sua área empresarial"}</h2><p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground">{admin ? "Como administrador, você já pode criar uma empresa sem informar uma chave." : "Cada chave gerada pelo ADM corresponde a um cadastro de empresa e pode ser usada uma única vez."}</p></div>
    <form onSubmit={submit} className="mt-6 space-y-3">
      {admin ? <label className="block"><span className="field-label">Nome da empresa</span><input aria-label="Nome da empresa" value={name} onChange={event => setName(event.target.value)} placeholder="Ex: Ateliê da Ana" className={inputCls} /></label> : <label className="block"><span className="field-label">Chave de acesso da empresa</span><input aria-label="Chave de acesso da empresa" value={code} onChange={event => setCode(formatCode(event.target.value))} placeholder="XXXX-XXXX-XXXX-XXXX" className={`${inputCls} text-center tracking-wider`} /></label>}
      <Button type="submit" disabled={busy} className="w-full glow-violet">{admin ? <Building2 /> : <KeyRound />}{busy ? "Habilitando…" : admin ? "Criar empresa e abrir gestão" : "Ativar empresa"}</Button>
    </form>
    <p className="mt-4 text-center font-mono text-[10px] text-muted-foreground">A logo é opcional e poderá ser adicionada depois, nas configurações da empresa.</p>
  </GlassCard>;
}

export function BusinessCompanySettings({ company, userId, open, onOpenChange, onSaved }: {
  company: BusinessCompany;
  userId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => Promise<void>;
}) {
  const [name, setName] = useState(company.name);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setName(company.name); setFile(null); setRemoveLogo(false);
    if (open) void businessLogoUrl(company.logoPath).then(setPreview); else setPreview(null);
  }, [company, open]);
  function choose(next: File | undefined) {
    if (!next) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(next.type)) return notify("Use uma logo PNG, JPG ou WebP.");
    if (next.size > 2 * 1024 * 1024) return notify("A logo deve ter no máximo 2 MB.");
    setFile(next); setRemoveLogo(false); setPreview(URL.createObjectURL(next));
  }
  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim()) return notify("O nome da empresa não pode ficar vazio.");
    setBusy(true);
    try {
      let logoPath = removeLogo ? null : company.logoPath;
      if (file) logoPath = await uploadBusinessLogo(file, userId, company.id);
      const { error } = await supabase.from("business_companies").update({ name: name.trim(), logo_path: logoPath }).eq("id", company.id);
      if (error) throw error;
      notify("Dados da empresa atualizados."); await onSaved(); onOpenChange(false);
    } catch (error) { notify(error instanceof Error ? error.message : "Não foi possível salvar a empresa."); }
    finally { setBusy(false); }
  }
  return <Dialog open={open} onOpenChange={next => { if (!busy) onOpenChange(next); }}><DialogContent><DialogHeader><DialogTitle>Configurações da empresa</DialogTitle><DialogDescription>Edite o nome e escolha uma logo opcional de até 2 MB.</DialogDescription></DialogHeader><form onSubmit={save} className="space-y-4">
    <div className="flex items-center gap-4"><div className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-2xl border border-border bg-muted/40">{preview ? <img src={preview} alt={`Logo de ${name}`} width={96} height={96} className="size-full object-cover" /> : <Building2 className="size-8 text-primary" />}</div><div className="space-y-2"><label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border px-3 py-2 text-sm hover:bg-muted"><ImagePlus className="size-4" />Escolher logo<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={event => choose(event.target.files?.[0])} /></label>{(preview || company.logoPath) && <Button type="button" variant="ghost" size="sm" onClick={() => { setFile(null); setPreview(null); setRemoveLogo(true); }}><Trash2 />Remover logo</Button>}</div></div>
    <label className="block"><span className="field-label">Nome da empresa</span><input aria-label="Nome da empresa em edição" value={name} onChange={event => setName(event.target.value)} className={inputCls} /></label>
    <Button type="submit" disabled={busy} className="w-full"><Save />{busy ? "Salvando…" : "Salvar empresa"}</Button>
  </form></DialogContent></Dialog>;
}
