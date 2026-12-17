import { useEffect, useState } from "react";
import { Building2, Check, ChevronDown, ChevronUp, Copy, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { appConfirm } from "@/lib/app-dialog";
import { GlassCard, SectionTitle } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";
import { formatCode } from "@/lib/license";
import { notify } from "@/lib/notify";

interface BusinessKeyRow { id: string; code: string; company_name: string; active: boolean; redeemed_at: string | null; created_at: string }
const inputCls = "w-full rounded-xl bg-muted/40 border border-border px-3 py-2.5 text-sm outline-none focus:border-primary font-mono";

export function AdminBusinessKeysCard() {
  const [, , user] = useStore();
  const [open, setOpen] = useState(false);
  const [companyName, setCompanyName] = useState("");
  const [rows, setRows] = useState<BusinessKeyRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  async function load() {
    const { data, error } = await supabase.from("business_access_keys").select("id,code,company_name,active,redeemed_at,created_at").order("created_at", { ascending: false }).limit(100);
    if (error) return notify("Não foi possível carregar as chaves empresariais.");
    setRows((data ?? []) as BusinessKeyRow[]);
  }
  useEffect(() => { if (open) void load(); }, [open]);
  async function generate(event: React.FormEvent) {
    event.preventDefault();
    if (!user || !companyName.trim()) return notify("Informe o nome da empresa que esta chave vai liberar.");
    setBusy(true);
    try {
      const { data: generated, error: codeError } = await supabase.rpc("gen_access_code");
      if (codeError) throw codeError;
      const { error } = await supabase.from("business_access_keys").insert({ code: String(generated), company_name: companyName.trim(), created_by: user.id });
      if (error) throw error;
      setCompanyName(""); notify(`Chave criada para "${companyName.trim()}".`); await load();
    } catch (error) { notify(error instanceof Error ? error.message : "Não foi possível gerar a chave."); }
    finally { setBusy(false); }
  }
  async function toggle(row: BusinessKeyRow) {
    if (row.redeemed_at) return;
    const { error } = await supabase.from("business_access_keys").update({ active: !row.active }).eq("id", row.id);
    if (error) return notify("Não foi possível alterar a chave.");
    await load();
  }
  async function remove(row: BusinessKeyRow) {
    if (row.redeemed_at || !await appConfirm(`Apagar a chave disponível de "${row.company_name}"?`)) return;
    const { error } = await supabase.from("business_access_keys").delete().eq("id", row.id);
    if (error) return notify("Não foi possível apagar a chave.");
    await load();
  }
  function copy(code: string) {
    void navigator.clipboard?.writeText(formatCode(code)); setCopied(code); window.setTimeout(() => setCopied(null), 1500);
  }
  return <GlassCard className="p-4 sm:p-5"><div className="flex items-start justify-between gap-3"><SectionTitle title="Admin · Chaves do Empreendedor" subtitle="uma chave exclusiva para cada cadastro de empresa" /><Button type="button" variant="ghost" size="icon" aria-label={open ? "Recolher chaves empresariais" : "Expandir chaves empresariais"} onClick={() => setOpen(!open)}>{open ? <ChevronUp /> : <ChevronDown />}</Button></div>
    {open && <div className="mt-4 space-y-4"><form onSubmit={generate} className="grid gap-2 sm:grid-cols-[1fr_auto]"><label><span className="field-label">Empresa vinculada à chave</span><input aria-label="Nome da empresa da chave" value={companyName} onChange={event => setCompanyName(event.target.value)} placeholder="Ex: Mercado São José" className={inputCls} /></label><div className="flex items-end"><Button type="submit" disabled={busy}><Plus />{busy ? "Gerando…" : "Gerar chave"}</Button></div></form>
      <div className="max-h-96 space-y-2 overflow-y-auto">{!rows.length ? <p className="font-mono text-xs text-muted-foreground">Nenhuma chave empresarial gerada.</p> : rows.map(row => <div key={row.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl border border-border p-3"><div className="flex min-w-0 items-center gap-2"><Building2 className="size-4 shrink-0 text-primary" /><div className="min-w-0"><p className="truncate text-sm font-semibold">{row.company_name}</p><code className="font-mono text-[11px] tracking-wider text-muted-foreground">{formatCode(row.code)}</code><p className={`mt-1 font-mono text-[9px] ${row.redeemed_at ? "text-muted-foreground" : row.active ? "text-primary" : "text-destructive"}`}>{row.redeemed_at ? `usada em ${new Date(row.redeemed_at).toLocaleDateString("pt-BR")}` : row.active ? "disponível" : "inativa"}</p></div></div><div className="flex items-center gap-1"><Button type="button" size="icon" variant="ghost" aria-label={`Copiar chave de ${row.company_name}`} onClick={() => copy(row.code)}>{copied === row.code ? <Check className="text-primary" /> : <Copy />}</Button>{!row.redeemed_at && <><Button type="button" size="sm" variant="ghost" onClick={() => toggle(row)}>{row.active ? "Desativar" : "Ativar"}</Button><Button type="button" size="icon" variant="ghost" aria-label={`Apagar chave de ${row.company_name}`} onClick={() => remove(row)}><Trash2 className="text-destructive" /></Button></>}</div></div>)}</div>
    </div>}
  </GlassCard>;
}
