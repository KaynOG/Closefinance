import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartTooltip } from "@/components/ChartTooltip";
import { useChartColors } from "@/lib/theme-colors";
import type { BusinessPaymentMethod } from "@/lib/business";

export interface BusinessChartPoint {
  month: string;
  label: string;
  vendas: number;
  custos: number;
  investimentos: number;
}

export function BusinessMonthlyChart({ data }: { data: BusinessChartPoint[] }) {
  const colors = useChartColors();
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 12, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
        <XAxis dataKey="label" tick={{ fill: "var(--muted-foreground)", fontSize: 11, fontFamily: "JetBrains Mono" }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 10, fontFamily: "JetBrains Mono" }} axisLine={false} tickLine={false} />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--muted)", opacity: 0.35 }} />
        <Legend wrapperStyle={{ fontFamily: "JetBrains Mono", fontSize: 11 }} />
        <Bar dataKey="vendas" name="Parcelas do mês" fill={colors.c3} radius={[7, 7, 2, 2]} animationDuration={700} />
        <Bar dataKey="custos" name="Custos + mercadoria" fill={colors.c2} radius={[7, 7, 2, 2]} animationDuration={700} animationBegin={100} />
        <Bar dataKey="investimentos" name="Investimentos" fill={colors.c1} radius={[7, 7, 2, 2]} animationDuration={700} animationBegin={180} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function BusinessPaymentChart({ data }: { data: Array<{ method: BusinessPaymentMethod; name: string; value: number }> }) {
  const colors = useChartColors();
  const palette = [colors.c1, colors.c2, colors.c3, colors.c4];
  const visible = data.filter(item => item.value > 0);
  if (!visible.length) return <div className="h-full grid place-items-center text-center text-sm text-muted-foreground font-mono">Registre vendas neste mês para comparar as formas de pagamento.</div>;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie data={visible} dataKey="value" nameKey="name" innerRadius="48%" outerRadius="78%" paddingAngle={4} stroke="var(--card)" strokeWidth={2} animationDuration={750}>
          {visible.map((item, index) => <Cell key={item.method} fill={palette[index % palette.length] ?? colors.c1} />)}
        </Pie>
        <Tooltip content={<ChartTooltip showTotal={false} />} />
        <Legend wrapperStyle={{ fontFamily: "JetBrains Mono", fontSize: 11 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function BusinessProductSalesChart({ data }: { data: Array<{ productId: string; name: string; value: number }> }) {
  const colors = useChartColors();
  const palette = [colors.c1, colors.c2, colors.c3, colors.c4];
  if (!data.length) return <div className="grid h-full place-items-center text-center text-sm text-muted-foreground">Nenhum produto vendido no mês selecionado.</div>;
  return <ResponsiveContainer width="100%" height="100%"><BarChart data={data} margin={{ top: 12, right: 8, left: -12, bottom: 16 }}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="name" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} interval={0} tickFormatter={name => String(name).length > 18 ? `${String(name).slice(0, 18)}…` : String(name)} /><YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} /><Tooltip content={<ChartTooltip showTotal={false} />} cursor={{ fill: "var(--muted)", opacity: 0.35 }} /><Bar dataKey="value" name="Valor total vendido" radius={[7, 7, 2, 2]} animationDuration={700}>{data.map((item, index) => <Cell key={item.productId} fill={palette[index % palette.length] ?? colors.c1} />)}</Bar></BarChart></ResponsiveContainer>;
}
