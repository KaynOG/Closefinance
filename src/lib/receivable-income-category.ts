/** Recebimentos de Devedores nunca herdam a categoria do cadastro. */
export function receivableIncomeCategoryId(categories: readonly { id: string; name: string; kind?: string }[]): string {
  const category = categories.find(item => item.kind === "income" && item.name.trim().toLowerCase() === "renda extra");
  if (!category) throw new Error("A categoria Renda extra não está disponível. Recarregue o app e tente novamente.");
  return category.id;
}