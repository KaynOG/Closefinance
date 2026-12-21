import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/ganhos")({
  beforeLoad: () => {
    throw redirect({ to: "/financas", search: { tab: "ganhos" }, replace: true });
  },
  head: () => ({ meta: [
    { title: "Ganhos — CloseFinance" },
    { name: "description", content: "Acesse seus ganhos na área unificada de Finanças." },
    { property: "og:title", content: "Ganhos — CloseFinance" },
    { property: "og:description", content: "Acesse seus ganhos na área unificada de Finanças." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
});
