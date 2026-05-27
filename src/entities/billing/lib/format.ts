/** Centavos → string de moeda BRL (ex.: 12000 → "R$ 120,00"). Pura. */
export function formatBRL(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
