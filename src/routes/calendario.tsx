import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/calendario")({
  beforeLoad: () => {
    throw redirect({ to: "/financas", search: { tab: "calendario" }, replace: true });
  },
  head: () => ({ meta: [
    { title: "Calendário — CloseFinance" },
    { name: "description", content: "Acesse seu calendário na área unificada de Finanças." },
    { property: "og:title", content: "Calendário — CloseFinance" },
    { property: "og:description", content: "Acesse seu calendário na área unificada de Finanças." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
});
