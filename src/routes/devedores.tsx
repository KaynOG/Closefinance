import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/devedores")({
  beforeLoad: () => {
    throw redirect({ to: "/dividas", search: { tab: "devedores" }, replace: true });
  },
  head: () => ({ meta: [
    { title: "Devedores — CloseFinance" },
    { name: "description", content: "Acesse seus valores a receber na área unificada de Dívidas e devedores." },
    { property: "og:title", content: "Devedores — CloseFinance" },
    { property: "og:description", content: "Acesse seus valores a receber na área unificada de Dívidas e devedores." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
});