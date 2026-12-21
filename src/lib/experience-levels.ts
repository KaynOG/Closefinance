export type ExperienceLevel = "beginner" | "intermediate" | "advanced";

export const EXPERIENCE_LEVELS: ReadonlyArray<{
  id: ExperienceLevel;
  name: string;
  description: string;
}> = [
  {
    id: "beginner",
    name: "Iniciante",
    description: "Nunca fiz nenhuma organização financeira e quero aprender.",
  },
  {
    id: "intermediate",
    name: "Intermediário",
    description: "Já anotei gastos e recebimentos no papel ou usei algumas planilhas.",
  },
  {
    id: "advanced",
    name: "Avançado",
    description: "Já usei planilhas, sei fazer um bom controle financeiro e até já investi.",
  },
];

export const EXPERIENCE_ROUTES: Record<Exclude<ExperienceLevel, "advanced">, readonly string[]> = {
  beginner: [
    "/",
    "/financas",
    "/ganhos",
    "/gastos",
    "/cartoes",
    "/bancos",
    "/categorias",
    "/perfil",
  ],
  intermediate: [
    "/",
    "/financas",
    "/ganhos",
    "/gastos",
    "/calendario",
    "/cartoes",
    "/bancos",
    "/dividas",
    "/devedores",
    "/categorias",
    "/missoes",
    "/perfil",
  ],
};

export function isExperienceLevel(value: unknown): value is ExperienceLevel {
  return value === "beginner" || value === "intermediate" || value === "advanced";
}

export function isRouteAllowedForExperience(level: ExperienceLevel | undefined, route: string): boolean {
  if (route === "/empreendedor") return true;
  const normalized = level && isExperienceLevel(level) ? level : "advanced";
  return normalized === "advanced" || EXPERIENCE_ROUTES[normalized].includes(route);
}

export function routesForExperience(level: ExperienceLevel | undefined, allRoutes: readonly string[]): string[] {
  return allRoutes.filter(route => isRouteAllowedForExperience(level, route));
}
