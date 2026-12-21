import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/gastos")({
  beforeLoad: () => {
    throw redirect({ to: "/financas", search: { tab: "gastos" }, replace: true });
  },
  head: () => ({ meta: [
    { title: "Gastos — CloseFinance" },
    { name: "description", content: "Acesse seus gastos na área unificada de Finanças." },
    { property: "og:title", content: "Gastos — CloseFinance" },
    { property: "og:description", content: "Acesse seus gastos na área unificada de Finanças." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
});
