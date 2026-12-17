import { describe, expect, it } from "vitest";
import { isRouteAllowedForExperience, routesForExperience } from "../src/lib/experience-levels";

const ALL_ROUTES = [
  "/", "/ganhos", "/gastos", "/transacoes", "/calendario", "/cartoes", "/bancos",
  "/dividas", "/devedores", "/assinaturas", "/projetos", "/categorias", "/missoes",
  "/educacao", "/bebe", "/perfil",
];

describe("abas por nível de experiência", () => {
  it("Iniciante mostra exatamente as sete abas essenciais", () => {
    expect(routesForExperience("beginner", ALL_ROUTES)).toEqual([
      "/", "/ganhos", "/gastos", "/cartoes", "/bancos", "/categorias", "/perfil",
    ]);
  });

  it("Intermediário mostra exatamente as onze abas escolhidas", () => {
    expect(routesForExperience("intermediate", ALL_ROUTES)).toEqual([
      "/", "/ganhos", "/gastos", "/calendario", "/cartoes", "/bancos", "/dividas",
      "/devedores", "/categorias", "/missoes", "/perfil",
    ]);
  });

  it("Avançado mostra todas as abas", () => {
    expect(routesForExperience("advanced", ALL_ROUTES)).toEqual(ALL_ROUTES);
  });

  it("contas antigas sem nível continuam com acesso avançado", () => {
    expect(isRouteAllowedForExperience(undefined, "/projetos")).toBe(true);
  });
});
