import { Command, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { useState } from "react";
import { searchStockProducts, type BusinessProduct } from "@/lib/business";
import { formatBRL } from "@/lib/store";

export function StockProductSearch({ products, selectedId, label, onSelect }: { products: BusinessProduct[]; selectedId: string; label: string; onSelect: (id: string) => void }) {
  const selected = products.find(product => product.id === selectedId);
  const [query, setQuery] = useState(selected?.name ?? "");
  const [searching, setSearching] = useState(!selected);
  const matches = searchStockProducts(products, query);
  return <Command shouldFilter={false} className="rounded-xl border border-border bg-muted/40">
    <CommandInput aria-label={label} placeholder="Digite a primeira letra do produto…" value={query} onFocus={() => setSearching(true)} onValueChange={value => { setQuery(value); setSearching(true); if (selectedId) onSelect(""); }} />
    {searching && <CommandList aria-label={`Sugestões de ${label}`} className="max-h-48">
      {!matches.length ? <p className="p-3 text-xs text-muted-foreground">Nenhum produto em estoque com esse início.</p> : matches.map(product => <CommandItem key={product.id} value={product.id} onSelect={() => { setQuery(product.name); setSearching(false); onSelect(product.id); }} className="m-1 rounded-lg p-2"><span className="min-w-0 flex-1 truncate">{product.name}</span><span className="shrink-0 text-[10px] text-muted-foreground">{product.stockQuantity?.toLocaleString("pt-BR")} {product.unit} · {formatBRL(product.price)}</span></CommandItem>)}
    </CommandList>}
  </Command>;
}