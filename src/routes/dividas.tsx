import { AppSelect } from "@/components/AppSelect";
import { PartialInstallmentPayment } from "@/components/PartialInstallmentPayment";
import { AppDatePicker } from "@/components/AppDatePicker";
import { IconPicker } from "@/components/IconPicker";
import { Button } from "@/components/ui/button";
import { InstallmentRecordEditor } from "@/components/InstallmentRecordEditor";
import { appConfirm } from "@/lib/app-dialog";
import { createFileRoute, Link } from "@tanstack/react-router";
import { TutorialBox } from "@/components/TutorialBox";
import { TUTORIALS } from "@/lib/tutorial-content";
import { AppShell } from "@/components/AppShell";
import { GlassCard, SectionTitle, Stat } from "@/components/ui-kit";
import { useStore, formatBRL, parseBRL, type Debt, type DebtInstallment } from "@/lib/store";
import { useEffect, useMemo, useState } from "react";
import {
  Plus, Trash2, Check, CalendarDays, Pencil, Wallet, Home, Car, GraduationCap, HeartPulse,
  Smartphone, Plane, ShoppingCart, Landmark, Dog, Zap, Receipt, ChevronDown, ChevronUp,
  CreditCard, Banknote, Coins, Fuel, Utensils, Shirt, Dumbbell, Baby, Book, Music,
  Gamepad2, Tv, Wifi, Droplets, Flame, Wrench, Hammer, Sofa, Bike, Bus, Ship,
  Stethoscope, Pill, Scissors, Gift, Briefcase, Building2, Store, Scale, Trees,
  Laptop, Camera, PawPrint, Sparkles, Cigarette, Wine, Coffee, Church, Umbrella, CheckCircle2,
} from "lucide-react";
import { notify } from "@/lib/notify";
import { RecordOrderControls, RecordMoveButtons, useRecordOrder } from "@/components/RecordOrderControls";
import { orderRecords, moveRecord } from "@/lib/record-order";
import { playExpense } from "@/lib/sound";
import { EXTRA_ICONS } from "@/lib/extra-icons";
import { allInstallmentsSettled } from "@/lib/record-settlement";

export const Route = createFileRoute("/dividas")({
  head: () => ({
    meta: [
      { title: "Dívidas — CloseFinance" },
      { name: "description", content: "Cadastre suas dívidas, acompanhe o roadmap das parcelas e debite automaticamente do banco escolhido." },
      { property: "og:title", content: "Dívidas — CloseFinance" },
      { property: "og:description", content: "Roadmap de parcelas com débito automático e integração com gastos e calendário." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DividasPage,
});

export const DEBT_ICONS = {
  ...EXTRA_ICONS,
  wallet: Wallet, home: Home, car: Car, study: GraduationCap, health: HeartPulse,
  phone: Smartphone, travel: Plane, shopping: ShoppingCart, bank: Landmark,
  pet: Dog, energy: Zap, bill: Receipt,
  card: CreditCard, cash: Banknote, coins: Coins, fuel: Fuel, food: Utensils,
  clothes: Shirt, gym: Dumbbell, baby: Baby, book: Book, music: Music,
  games: Gamepad2, tv: Tv, internet: Wifi, water: Droplets, gas: Flame,
  repair: Wrench, reform: Hammer, furniture: Sofa, bike: Bike, bus: Bus, boat: Ship,
  doctor: Stethoscope, medicine: Pill, beauty: Scissors, gift: Gift,
  work: Briefcase, company: Building2, store: Store, legal: Scale, garden: Trees,
  tech: Laptop, camera: Camera, paw: PawPrint, other: Sparkles,
  tobacco: Cigarette, drinks: Wine, coffee: Coffee, church: Church, insurance: Umbrella,
} as const;
type DebtIconKey = keyof typeof DEBT_ICONS;

const COLORS = ["#540BD3", "#FF6B1A", "#22C3CC", "#FFCC00", "#2BD9A1", "#FF4D6D", "#820432", "#006F77"];
const inputCls = "w-full rounded-xl bg-white/5 border border-border px-3 py-2.5 text-sm outline-none focus:border-primary focus:bg-white/10 font-mono";

function todayISO() { return new Date().toISOString().slice(0, 10); }
function addMonthsISO(iso: string, n: number) {
  const d = new Date(iso + "T00:00:00");
  const day = d.getDate();
  const target = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(day, lastDay));
  return `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, "0")}-${String(target.getDate()).padStart(2, "0")}`;
}
function fmtDate(iso: string) { return new Date(iso + "T00:00:00").toLocaleDateString("pt-BR"); }

function DividasPage() {
  const [{ debts, banks, categories, currentUserId }, api] = useStore();
  const [showForm, setShowForm] = useState(false);
  const [paidOpen, setPaidOpen] = useState(false);
  const [order, setOrder] = useRecordOrder(currentUserId, "debts");
  const [moving, setMoving] = useState(false);
  useEffect(() => {
    if (!currentUserId || !debts.length) return;
    const key = `cf_paid_debts_${currentUserId}`;
    try {
      const ids: unknown = JSON.parse(localStorage.getItem(key) || "[]");
      if (Array.isArray(ids) && ids.length) {
        Promise.all(debts.filter(d => ids.includes(d.id) && !d.archived).map(d => api.updateDebt(d.id, { archived: true })))
          .then(results => { if (results.every(Boolean)) localStorage.removeItem(key); });
      }
    } catch { /* Ignore invalid legacy preferences. */ }
  }, [currentUserId, debts, api]);
  const activeDebts = orderRecords(debts.filter(d => !d.archived), order);
  const paidDebts = debts.filter(d => d.archived);
  async function moveDebt(id: string, direction: -1 | 1) {
    setMoving(true);
    try { await api.reorderDebts(moveRecord(activeDebts, id, direction)); }
    finally { setMoving(false); }
  }

  const totals = useMemo(() => {
    let total = 0, paid = 0, openAmount = 0, nextDate: string | null = null, nextAmount = 0;
    for (const d of debts) {
      for (const i of d.installments) {
        total += i.amount;
        if (i.paid) paid += i.amount;
        else {
          openAmount += i.amount;
          if (!nextDate || i.dueDate < nextDate) { nextDate = i.dueDate; nextAmount = i.amount; }
        }
      }
    }
    return { total, paid, openAmount, nextDate, nextAmount };
  }, [debts]);

  return (
    <AppShell>
      <TutorialBox {...TUTORIALS.dividas} />
      <SectionTitle
        title="Dívidas"
        subtitle="Roadmap de parcelas, débito automático e integração com gastos e calendário"
        action={
          <button onClick={() => setShowForm(v => !v)}
            className="rounded-xl bg-primary text-primary-foreground px-4 py-2.5 text-sm font-semibold flex items-center gap-2 active:scale-[0.97] transition">
            <Plus className="size-4" /> Nova dívida
          </button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <Stat label="Total das dívidas" value={formatBRL(totals.total)} accent="crimson" />
        <Stat label="Já pago" value={formatBRL(totals.paid)} accent="success" />
        <Stat label="Em aberto" value={formatBRL(totals.openAmount)} accent="yellow" />
        <Stat
          label="Próxima parcela"
          value={totals.nextDate ? formatBRL(totals.nextAmount) : "—"}
          sub={totals.nextDate ? fmtDate(totals.nextDate) : "nenhuma pendente"}
          accent="teal"
        />
      </div>

      {showForm && (
        <DebtForm
          banks={banks}
          categories={categories}
          onCancel={() => setShowForm(false)}
          onCreate={async (payload) => {
            const created = await api.addDebt(payload);
            if (created) {
              playExpense();
              notify(`Dívida "${payload.name}" criada — marque cada parcela como paga para lançar o gasto.`);
              setShowForm(false);
            } else {
              notify("Não foi possível criar a dívida.");
            }
          }}
        />
      )}

      {debts.length > 0 && <RecordOrderControls value={order} onChange={setOrder} />}

      {activeDebts.length === 0 && paidDebts.length === 0 && !showForm ? (
        <GlassCard>
          <p className="text-sm text-muted-foreground">
            Você ainda não cadastrou dívidas. Crie uma para gerar automaticamente as parcelas como gastos —
            elas aparecem também em <Link to="/financas" search={{ tab: "gastos" }} className="text-primary underline">Gastos</Link> e no{" "}
            <Link to="/financas" search={{ tab: "calendario" }} className="text-primary underline">Calendário</Link>.
          </p>
        </GlassCard>
      ) : (
        <div className="space-y-4">
          {activeDebts.map((d, index) => (
            <div key={d.id} data-record-id={d.id}>
            {order === "custom" && <RecordMoveButtons name={d.name} first={index === 0} last={index === activeDebts.length - 1} busy={moving} onMove={direction => moveDebt(d.id, direction)} />}
            <DebtCard
              debt={d}
              bankName={banks.find(b => b.id === d.bankId)?.name}
              onTogglePaid={async (inst) => {
                if (!inst.paid && !await appConfirm(`Tem certeza de que a parcela ${inst.number} de "${d.name}" foi paga? A data dela será ajustada para hoje.`)) return;
                await api.setInstallmentPaid(d.id, inst.id, !inst.paid);
                if (!inst.paid && d.installments.every(i => i.paid || i.id === inst.id)) {
                  if (await appConfirm(`Parabéns! Você quitou todas as parcelas de "${d.name}"!\n\nDeseja mover essa dívida para o bloco "Dívidas pagas" no final da página?`)) {
                    if (!await api.updateDebt(d.id, { archived: true })) return;
                    notify(`"${d.name}" movida para Dívidas pagas.`);
                  }
                }
              }}
              onComplete={async () => {
                if (!allInstallmentsSettled(d.installments)) return;
                if (!await appConfirm(`Concluir a dívida "${d.name}"? Todas as ${d.installments.length} parcelas estão marcadas como pagas. Ela será movida para "Dívidas pagas".`)) return;
                if (await api.updateDebt(d.id, { archived: true })) notify(`"${d.name}" concluída e movida para Dívidas pagas.`);
              }}
              onRename={async (name) => { if (!await api.updateDebt(d.id, { name })) throw new Error("Não foi possível salvar o nome"); notify("Nome da dívida atualizado nos gastos."); }}
              onAppearance={async (patch) => { if (!await api.updateDebt(d.id, patch)) throw new Error("Não foi possível salvar a aparência"); }}
              onUpdateInstallment={(inst, patch) => api.updateInstallment(d.id, inst.id, patch)}
              onRemoveInstallment={async inst => {
                const details = inst.paid ? ' O gasto vinculado também será apagado e o débito aplicado ao banco será estornado.' : '';
                const last = d.installments.length === 1 ? ' Como é a última parcela, a dívida também será removida.' : '';
                if (!await appConfirm(`Apagar a parcela ${inst.number} de "${d.name}"? O total será reduzido em ${formatBRL(inst.amount)}.${details}${last}`)) return;
                await api.removeDebtInstallment(d.id, inst.id);
              }}
              onRemove={async () => {
                if (!await appConfirm(`Apagar a dívida "${d.name}" e todos os gastos das parcelas?`)) return;
                await api.removeDebt(d.id);
                notify("Dívida removida.");
              }}
            />
            </div>
          ))}
        </div>
      )}

      {paidDebts.length > 0 && (
        <GlassCard className="mt-6">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2.5">
              <div className="size-9 rounded-lg grid place-items-center bg-[#2BD9A1]/15 text-[#2BD9A1]"><Check className="size-4" /></div>
              <div>
                <h2 className="text-base font-semibold">Dívidas pagas</h2>
                <p className="text-[11px] font-mono text-muted-foreground">{paidDebts.length} {paidDebts.length === 1 ? "dívida quitada" : "dívidas quitadas"} · todas as parcelas marcadas como pagas 🎉</p>
              </div>
            </div>
            <button onClick={() => setPaidOpen(o => !o)} data-no-sound aria-expanded={paidOpen}
              className="rounded-lg border border-border px-3 py-1.5 text-xs font-mono hover:bg-white/5 transition active:scale-95 flex items-center gap-1.5">
              {paidOpen ? <><ChevronUp className="size-3.5" /> Ocultar</> : <><ChevronDown className="size-3.5" /> Mostrar</>}
            </button>
          </div>
          {paidOpen && (
            <ul className="mt-4 divide-y divide-white/5">
              {paidDebts.map(d => {
                const Icon = DEBT_ICONS[(d.icon as DebtIconKey)] ?? Wallet;
                const total = d.installments.reduce((s, i) => s + i.amount, 0);
                return (
                  <li key={d.id} className="flex items-center gap-3 py-3">
                    <div className="size-9 rounded-xl grid place-items-center shrink-0"
                      style={{ background: `${d.color}22`, color: d.color, border: `1px solid ${d.color}55` }}>
                      <Icon className="size-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium truncate">{d.name}</p>
                      <p className="text-[11px] font-mono text-muted-foreground">
                        {d.installments.length} parcelas · {formatBRL(total)} quitados
                      </p>
                    </div>
                    <button
                      onClick={async () => { if (await api.updateDebt(d.id, { archived: false })) notify(`"${d.name}" voltou para a lista de dívidas.`); }}
                      className="shrink-0 rounded-lg border border-border px-3 py-1.5 text-[11px] font-mono hover:bg-white/5">
                      Restaurar
                    </button>
                    <button
                      onClick={async () => {
                        if (!await appConfirm(`Apagar a dívida quitada "${d.name}" e todos os gastos das parcelas?`)) return;
                        await api.removeDebt(d.id);
                        notify("Dívida removida.");
                      }}
                      className="shrink-0 rounded-lg border border-border p-2 text-[#FF4D6D] hover:bg-[#FF4D6D]/15" aria-label="Remover dívida">
                      <Trash2 className="size-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </GlassCard>
      )}
    </AppShell>
  );
}

// ---------------- FORM ----------------
function DebtForm({ banks, categories, onCreate, onCancel }: {
  banks: { id: string; name: string }[];
  categories: { id: string; name: string; kind?: string }[];
  onCreate: (p: {
    name: string; icon: string; color: string; totalAmount: number;
    bankId?: string; categoryId?: string; note?: string;
    installments: { number: number; amount: number; dueDate: string }[];
  }) => void | Promise<void>;
  onCancel: () => void;
}) {
  const [form, setForm] = useState({
    name: "", icon: "wallet" as DebtIconKey, color: COLORS[0],
    total: "", count: "12", firstDate: todayISO(), bankId: "", categoryId: "", note: "",
  });
  const [mode, setMode] = useState<"equal" | "custom">("equal");
  const [rows, setRows] = useState<{ amount: string; dueDate: string }[] | null>(null);

  const count = Math.max(1, Math.min(120, parseInt(form.count) || 1));
  const totalNum = parseBRL(form.total) || 0;

  const equalRows = useMemo(() => {
    const per = totalNum / count;
    return Array.from({ length: count }, (_, i) => ({
      amount: per ? per.toFixed(2) : "",
      dueDate: addMonthsISO(form.firstDate, i),
    }));
  }, [totalNum, count, form.firstDate]);

  const preview = mode === "custom" && rows ? rows : equalRows;
  const sum = preview.reduce((s, r) => s + (parseBRL(r.amount) || 0), 0);

  function editRow(i: number, patch: Partial<{ amount: string; dueDate: string }>) {
    const base = preview.map(r => ({ ...r }));
    base[i] = { ...base[i], ...patch };
    setRows(base);
    setMode("custom");
  }
  function switchMode(next: "equal" | "custom") {
    setMode(next);
    if (next === "custom") setRows(preview.map(r => ({ ...r })));
    else setRows(null);
  }
  function addRow() {
    const base = preview.map(r => ({ ...r }));
    const last = base[base.length - 1];
    base.push({ amount: "", dueDate: last ? addMonthsISO(last.dueDate, 1) : form.firstDate });
    setRows(base);
    setMode("custom");
    setForm(f => ({ ...f, count: String(base.length) }));
  }
  function removeRow(i: number) {
    if (preview.length <= 1) return;
    const base = preview.filter((_, idx) => idx !== i).map(r => ({ ...r }));
    setRows(base);
    setMode("custom");
    setForm(f => ({ ...f, count: String(base.length) }));
  }


  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) return notify("Dê um nome à dívida.");
    const installments = preview.map((r, i) => ({
      number: i + 1,
      amount: parseBRL(r.amount) || 0,
      dueDate: r.dueDate,
    }));
    if (installments.some(p => p.amount <= 0)) return notify("Todas as parcelas precisam ter valor.");
    await onCreate({
      name: form.name.trim(),
      icon: form.icon,
      color: form.color,
      totalAmount: installments.reduce((s, p) => s + p.amount, 0),
      bankId: form.bankId || undefined,
      categoryId: form.categoryId || undefined,
      note: form.note.trim() || undefined,
      installments,
    });
  }

  const expenseCats = categories.filter(c => c.kind !== "income");

  return (
    <GlassCard className="mb-4">
      <form onSubmit={submit} className="space-y-3">
        <h3 className="font-bold text-lg">Nova dívida</h3>

        <div className="grid md:grid-cols-2 gap-3">
          <Field label="Nome da dívida">
            <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
              placeholder="Ex: Empréstimo do carro" className={inputCls} />
          </Field>
          <Field label={mode === "custom" ? "Valor total (soma das parcelas)" : "Valor total (R$)"}>
            {mode === "custom" ? (
              <input value={formatBRL(sum)} readOnly className={`${inputCls} opacity-70`} />
            ) : (
              <input value={form.total} onChange={e => { setForm({ ...form, total: e.target.value }); setRows(null); }}
                inputMode="decimal" placeholder="0,00" className={inputCls} />
            )}
          </Field>
          <Field label="Quantidade de parcelas">
            <input type="number" min={1} max={120} value={form.count}
              onChange={e => {
                setForm({ ...form, count: e.target.value });
                const n = Math.max(1, Math.min(120, parseInt(e.target.value) || 1));
                if (mode === "custom") {
                  const base = preview.map(r => ({ ...r }));
                  while (base.length < n) {
                    const last = base[base.length - 1];
                    base.push({ amount: "", dueDate: last ? addMonthsISO(last.dueDate, 1) : form.firstDate });
                  }
                  setRows(base.slice(0, n));
                } else setRows(null);
              }} className={inputCls} />
          </Field>

          <Field label="Data da 1ª parcela">
            <AppDatePicker aria-label="Data da 1ª parcela" type="date" value={form.firstDate}
              onChange={e => {
                const v = e.target.value;
                setForm({ ...form, firstDate: v });
                if (mode === "custom") setRows(preview.map((r, i) => ({ ...r, dueDate: addMonthsISO(v, i) })));
                else setRows(null);
              }} className={inputCls} />
          </Field>

          <Field label="Banco debitado automaticamente">
            <AppSelect aria-label="Banco" value={form.bankId} onChange={e => setForm({ ...form, bankId: e.target.value })} className={inputCls}>
              <option value="">Nenhum (só registrar o gasto)</option>
              {banks.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </AppSelect>
          </Field>
          <Field label="Categoria do gasto">
            <AppSelect aria-label="Categoria" value={form.categoryId} onChange={e => setForm({ ...form, categoryId: e.target.value })} className={inputCls}>
              <option value="">Sem categoria</option>
              {expenseCats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </AppSelect>
          </Field>
        </div>

        <Field label="Ícone">
          <IconPicker options={Object.entries(DEBT_ICONS).map(([id, icon]) => ({ id, icon, label: icon.displayName ?? id }))} value={form.icon} onChange={icon => setForm({ ...form, icon: icon as DebtIconKey })} />
        </Field>

        <Field label="Cor">
          <div className="flex flex-wrap gap-2">
            {COLORS.map(c => (
              <button key={c} type="button" onClick={() => setForm({ ...form, color: c })}
                className={`size-8 rounded-full border-2 transition ${form.color === c ? "scale-110 border-white" : "border-transparent"}`}
                style={{ background: c }} aria-label={`Cor ${c}`} />
            ))}
          </div>
        </Field>

        <Field label="Observação (opcional)">
          <input value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} className={inputCls} />
        </Field>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
              Parcelas — ajuste data e valor de cada uma
            </p>
            <div className="flex rounded-xl border border-border overflow-hidden text-[11px] font-mono">
              <button type="button" onClick={() => switchMode("equal")}
                className={`px-3 py-1.5 transition ${mode === "equal" ? "bg-primary text-primary-foreground" : "hover:bg-white/5"}`}>
                Valores iguais
              </button>
              <button type="button" onClick={() => switchMode("custom")}
                className={`px-3 py-1.5 transition ${mode === "custom" ? "bg-primary text-primary-foreground" : "hover:bg-white/5"}`}>
                Valores desiguais
              </button>
            </div>
          </div>
          <div className="max-h-72 overflow-y-auto pr-1 space-y-2">
            {preview.map((r, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="text-[11px] font-mono text-muted-foreground w-10 shrink-0">{i + 1}/{preview.length}</span>
                <AppDatePicker aria-label="Data" type="date" value={r.dueDate} onChange={e => editRow(i, { dueDate: e.target.value })} className={inputCls} />
                <input value={r.amount} onChange={e => editRow(i, { amount: e.target.value })} inputMode="decimal" placeholder="0,00" className={inputCls} />
                {mode === "custom" && (
                  <button type="button" onClick={() => removeRow(i)} aria-label="Remover parcela"
                    className="rounded-lg border border-border p-2 text-[#FF4D6D] hover:bg-[#FF4D6D]/15 shrink-0">
                    <Trash2 className="size-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 mt-2">
            {mode === "custom" ? (
              <button type="button" onClick={addRow}
                className="rounded-xl border border-border px-3 py-1.5 text-[11px] font-mono hover:bg-white/5 flex items-center gap-1.5">
                <Plus className="size-3.5" /> Adicionar parcela
              </button>
            ) : <span />}
            <span className="text-[11px] font-mono text-muted-foreground">Soma das parcelas: {formatBRL(sum)}</span>
          </div>
        </div>


        <div className="flex flex-wrap gap-2 pt-1">
          <button type="submit" data-sound="success"
            className="rounded-xl bg-primary text-primary-foreground font-semibold px-5 py-3 flex items-center gap-2 active:scale-[0.98] transition">
            <Plus className="size-4" /> Criar dívida e lançar parcelas
          </button>
          <button type="button" onClick={onCancel} className="rounded-xl border border-border px-5 py-3 text-sm font-mono hover:bg-white/5">
            Cancelar
          </button>
        </div>
        <p className="text-[11px] font-mono text-muted-foreground">
          Cada parcela vira um gasto na data escolhida. Com banco selecionado, o valor é debitado do saldo na data do pagamento.
        </p>
      </form>
    </GlassCard>
  );
}

// ---------------- ROADMAP CARD ----------------
function DebtCard({ debt, bankName, onTogglePaid, onComplete, onRename, onAppearance, onUpdateInstallment, onRemoveInstallment, onRemove }: {
  debt: Debt;
  bankName?: string;
  onTogglePaid: (i: DebtInstallment) => void;
  onComplete: () => void | Promise<void>;
  onRename: (name: string) => void | Promise<void>;
  onAppearance: (patch: { color: string; icon: string }) => void | Promise<void>;
  onUpdateInstallment: (i: DebtInstallment, patch: { amount?: number; dueDate?: string }) => void | Promise<void>;
  onRemoveInstallment: (i: DebtInstallment) => void | Promise<void>;
  onRemove: () => void;
}) {
  const [open, setOpen] = useState(true);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(debt.name);
  const Icon = DEBT_ICONS[(debt.icon as DebtIconKey)] ?? Wallet;
  const paidCount = debt.installments.filter(i => i.paid).length;
  const fullyPaid = allInstallmentsSettled(debt.installments);
  const total = debt.installments.reduce((s, i) => s + i.amount, 0);
  const paidAmount = debt.installments.filter(i => i.paid).reduce((s, i) => s + i.amount, 0);
  const pct = total > 0 ? Math.round((paidAmount / total) * 100) : 0;
  const today = todayISO();

  function commitName() {
    const v = nameDraft.trim();
    setEditingName(false);
    if (!v || v === debt.name) { setNameDraft(debt.name); return; }
    onRename(v);
  }

  return (
    <GlassCard>
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3 min-w-0">
          <div className="size-11 rounded-2xl grid place-items-center shrink-0"
            style={{ background: `${debt.color}22`, color: debt.color, border: `1px solid ${debt.color}55` }}>
            <Icon className="size-5" />
          </div>
          <div className="min-w-0">
            {editingName ? (
              <input
                autoFocus
                value={nameDraft}
                onChange={e => setNameDraft(e.target.value)}
                onBlur={commitName}
                onKeyDown={e => { if (e.key === "Enter") commitName(); if (e.key === "Escape") { setNameDraft(debt.name); setEditingName(false); } }}
                className="font-bold text-base bg-white/5 border border-border rounded-lg px-2 py-1 outline-none focus:border-primary w-full"
              />
            ) : (
              <h3 className="font-bold text-base break-words flex items-center gap-2">
                {debt.name}
                <button onClick={() => { setNameDraft(debt.name); setEditingName(true); }}
                  className="text-muted-foreground hover:text-foreground" aria-label="Editar nome da dívida">
                  <Pencil className="size-3.5" />
                </button>
              </h3>
            )}
            <p className="text-[11px] font-mono text-muted-foreground break-words">
              {paidCount}/{debt.installments.length} parcelas · {formatBRL(paidAmount)} de {formatBRL(total)}
              {bankName ? ` · débito em ${bankName}` : " · sem débito automático"}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {fullyPaid && (
            <button type="button" onClick={onComplete} className="inline-flex items-center gap-1.5 rounded-lg border border-success/50 bg-success/10 px-3 py-2 text-xs font-semibold text-success transition hover:bg-success/20 active:scale-95">
              <CheckCircle2 className="size-4" /> Concluir dívida
            </button>
          )}
          <InstallmentRecordEditor color={debt.color} icon={debt.icon} iconOptions={Object.entries(DEBT_ICONS).map(([id, icon]) => ({ id, icon, label: icon.displayName ?? id }))} onAppearance={onAppearance} kind="debt" name={debt.name} installments={debt.installments} onRename={onRename} onUpdate={(inst, patch) => { const original = debt.installments.find(i => i.id === inst.id); if (original) return onUpdateInstallment(original, patch); }} />
          <button onClick={() => setOpen(v => !v)} data-no-sound

            className="rounded-lg border border-border p-2 hover:bg-white/5" aria-label={open ? "Retrair" : "Expandir"}>
            {open ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
          </button>
          <button onClick={onRemove} className="rounded-lg border border-border p-2 hover:bg-[#FF4D6D]/15 text-[#FF4D6D]" aria-label="Remover dívida">
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>

      <div className="mt-3 h-2 rounded-full bg-white/10 overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: debt.color }} />
      </div>
      <p className="text-[10px] font-mono text-muted-foreground mt-1">{pct}% quitado</p>

      {debt.note && <p className="text-xs text-muted-foreground mt-2 break-words">{debt.note}</p>}

      {open && (
        <div className="mt-4 overflow-x-auto -mx-1 px-1">
          <ol className="flex gap-3 min-w-max pb-2">
            {debt.installments.map((inst, idx) => {
              const late = !inst.paid && inst.dueDate < today;
              return (
                <li key={inst.id} className="relative">
                  {idx > 0 && (
                    <span className="absolute -left-3 top-1/2 w-3 h-px" style={{ background: inst.paid ? debt.color : "rgba(255,255,255,0.15)" }} />
                  )}
                  <div className={`w-48 rounded-2xl border p-3 transition ${inst.paid ? "bg-white/5" : late ? "border-[#FF4D6D]/60 bg-[#FF4D6D]/5" : "border-border"}`}
                    style={inst.paid ? { borderColor: debt.color, background: `${debt.color}12` } : undefined}>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                        Parcela {inst.number}/{debt.installments.length}
                      </span>
                      <button
                        onClick={() => onTogglePaid(inst)}
                        data-sound="check"
                        className={`size-6 rounded-md grid place-items-center border transition active:scale-95 ${inst.paid ? "text-white" : "border-border text-muted-foreground hover:bg-white/10"}`}
                        style={inst.paid ? { background: debt.color, borderColor: debt.color } : undefined}
                        aria-label={inst.paid ? "Marcar como não paga" : "Marcar como paga"}
                      >
                        <Check className="size-3.5" />
                      </button>
                    </div>
                    <AmountInput
                      value={inst.amount}
                      onCommit={v => onUpdateInstallment(inst, { amount: v })}
                    />

                    <label className="mt-1 flex items-center gap-1.5 text-[11px] font-mono text-muted-foreground">
                      <CalendarDays className="size-3.5 shrink-0" />
                      <AppDatePicker aria-label="Data" type="date" value={inst.dueDate}
                        onChange={e => onUpdateInstallment(inst, { dueDate: e.target.value })}
                        className="bg-transparent outline-none w-full" />
                    </label>
                    <p className={`mt-1.5 text-[10px] font-mono ${inst.paid ? "text-[#2BD9A1]" : late ? "text-[#FF4D6D]" : "text-muted-foreground"}`}>
                      {inst.paid ? "Paga" : late ? "Atrasada" : "Agendada"}
                    </p>
                    {!inst.paid && <PartialInstallmentPayment kind="debt" recordId={debt.id} name={debt.name} installmentId={inst.id} installments={debt.installments.map(row => ({ id: row.id, number: row.number, amount: row.amount, dueDate: row.dueDate, settled: row.paid }))} />}
                    <button
                      onClick={() => onRemoveInstallment(inst)}
                      aria-label={`Apagar parcela ${inst.number} de ${debt.name}`}
                      title="Apagar parcela"
                      className="mt-2 ml-auto grid size-7 place-items-center rounded-lg text-[#FF6B1A] transition hover:bg-[#FF6B1A]/15 active:scale-95"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </GlassCard>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}

function AmountInput({ value, onCommit }: { value: number; onCommit: (v: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  function commit() {
    const raw = draft;
    setDraft(null);
    if (raw === null) return;
    const v = parseBRL(raw);
    if (!isNaN(v) && v > 0 && v !== value) onCommit(v);
  }
  return (
    <input
      value={draft ?? String(value)}
      onChange={e => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={e => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
      inputMode="decimal"
      className="mt-2 w-full bg-transparent text-lg font-bold font-mono outline-none"
    />
  );
}
