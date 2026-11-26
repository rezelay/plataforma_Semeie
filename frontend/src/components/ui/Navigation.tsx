import type { ReactNode } from "react";
import { cn } from "@/lib/forms";
import { Icon } from "./Icon";

/** Paginação com contagem total e botões anterior/próxima (RNF01). */
export function Pagination({
  pagina,
  totalPaginas,
  totalItens,
  onChange,
  carregando,
}: {
  pagina: number;
  totalPaginas: number;
  totalItens: number;
  onChange: (pagina: number) => void;
  carregando?: boolean;
}) {
  if (totalPaginas <= 1) {
    return totalItens > 0 ? (
      <p className="mt-4 text-xs font-semibold text-secondary">
        {totalItens} {totalItens === 1 ? "registro" : "registros"}
      </p>
    ) : null;
  }
  const botao =
    "inline-flex min-h-10 items-center gap-1.5 rounded-full border border-primary/15 bg-white px-4 text-xs font-extrabold transition hover:border-primary disabled:opacity-40 disabled:hover:border-primary/15";
  return (
    <nav aria-label="Paginação" className="mt-5 flex flex-wrap items-center justify-between gap-3">
      <p className="text-xs font-semibold text-secondary" aria-live="polite">
        Página <b className="text-primary">{pagina}</b> de {totalPaginas} · {totalItens} registros
        {carregando && " · carregando…"}
      </p>
      <div className="flex gap-2">
        <button type="button" className={botao} disabled={pagina <= 1} onClick={() => onChange(pagina - 1)}>
          <Icon name="chevronLeft" size={16} /> Anterior
        </button>
        <button type="button" className={botao} disabled={pagina >= totalPaginas} onClick={() => onChange(pagina + 1)}>
          Próxima <Icon name="chevron" size={16} />
        </button>
      </div>
    </nav>
  );
}

/** Grupo de "chips" de filtro (um selecionado por vez), navegável por teclado. */
export function FilterChips<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  label: string;
  options: { value: T; label: ReactNode }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn("scrollbar-none relative -mx-1 flex gap-2 overflow-x-auto px-1 py-1", className)}>
      {options.map((opcao) => {
        const ativo = opcao.value === value;
        return (
          <button
            key={opcao.value}
            type="button"
            aria-pressed={ativo}
            onClick={() => onChange(opcao.value)}
            className={cn(
              "shrink-0 rounded-full px-4 py-2.5 text-xs font-extrabold transition",
              ativo ? "bg-primary text-white" : "border border-primary/15 bg-white hover:border-primary",
            )}
          >
            {opcao.label}
          </button>
        );
      })}
    </div>
  );
}

/** Tabela responsiva: vira cartões empilhados no celular (cada célula mostra o rótulo da coluna). */
export function DataTable<T>({
  caption,
  columns,
  rows,
  rowKey,
}: {
  caption: string;
  columns: { header: string; cell: (row: T) => ReactNode; className?: string; hideLabelOnMobile?: boolean }[];
  rows: T[];
  rowKey: (row: T) => string;
}) {
  return (
    <div className="overflow-hidden rounded-[1.2rem] border border-line bg-white shadow-[var(--shadow-card)]">
      <table className="w-full border-collapse text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="hidden bg-background/70 md:table-header-group">
          <tr>
            {columns.map((c) => (
              <th key={c.header} scope="col" className={cn("px-5 py-3 text-xs font-extrabold text-secondary", c.className)}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={rowKey(row)}
              className="grid gap-2 border-t border-line p-4 first:border-t-0 md:table-row md:p-0 md:first:border-t md:hover:bg-highlight/10"
            >
              {columns.map((c) => (
                <td key={c.header} className={cn("block align-middle md:table-cell md:px-5 md:py-4", c.className)}>
                  {!c.hideLabelOnMobile && (
                    <span className="mb-0.5 block text-[0.7rem] font-bold text-secondary md:hidden">{c.header}</span>
                  )}
                  {c.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
