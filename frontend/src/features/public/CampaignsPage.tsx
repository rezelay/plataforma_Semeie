import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useSearchParams } from "react-router";
import { campanhasApi } from "@/api/endpoints";
import { chaves, useLista } from "@/api/queries";
import type { CategoriaAlimento } from "@/api/types";
import { Reveal } from "@/components/ui/Motion";
import { FilterChips, Pagination } from "@/components/ui/Navigation";
import { CardGridSkeleton, EmptyState, ErrorState } from "@/components/ui/States";
import { Button } from "@/components/ui/Button";
import { categorias, listaCategorias } from "@/lib/labels";
import { useTitle } from "@/lib/useTitle";
import { CampaignCard } from "./CampaignCard";
import { useDestinoApoio } from "./campaignUtils";

const TAMANHO = 9;

/** RF23: campanhas ativas com filtros por categoria e cidade (guardados na URL, para compartilhar). */
export function CampaignsPage() {
  useTitle("Campanhas");
  const [params, setParams] = useSearchParams();
  const categoria = (params.get("categoria") ?? "") as CategoriaAlimento | "";
  const cidade = params.get("cidade") ?? "";
  const pagina = Number(params.get("pagina") ?? "1") || 1;
  const destinoApoio = useDestinoApoio();

  const atualizar = (mudancas: Record<string, string>) => {
    const novo = new URLSearchParams(params);
    for (const [k, v] of Object.entries(mudancas)) {
      if (v) novo.set(k, v);
      else novo.delete(k);
    }
    if (!("pagina" in mudancas)) novo.delete("pagina");
    setParams(novo, { replace: true });
  };

  const opcoes = useQuery({
    queryKey: [...chaves.campanhas, "ativas", "opcoes"],
    queryFn: () => campanhasApi.listarAtivas({ tamanhoPagina: 50 }),
  });
  const cidades = useMemo(() => [...new Set(opcoes.data?.itens.map((c) => c.cidade))].sort(), [opcoes.data]);

  const lista = useLista([...chaves.campanhas, "ativas", { categoria, cidade, pagina }], () =>
    campanhasApi.listarAtivas({
      categoria: categoria || undefined,
      cidade: cidade || undefined,
      pagina,
      tamanhoPagina: TAMANHO,
    }),
  );

  return (
    <div className="mx-auto max-w-[1180px] px-5 py-14 lg:px-8 lg:py-20">
      <p className="eyebrow eyebrow-line">Campanhas ativas</p>
      <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
        <h1 className="section-title">
          Escolha uma causa e <em>apoie.</em>
        </h1>
        <p className="max-w-[440px] leading-7 text-secondary">
          Organizações verificadas criam campanhas com meta e prazo. O progresso só sobe quando a doação é entregue.
        </p>
      </div>

      <div className="mt-10 grid gap-4 rounded-[1.4rem] border border-line bg-white p-4 sm:p-5 lg:grid-cols-[1fr_260px] lg:items-center">
        <FilterChips
          label="Filtrar por categoria"
          value={categoria}
          onChange={(v) => atualizar({ categoria: v })}
          options={[{ value: "" as const, label: "Todas" }, ...listaCategorias.map((c) => ({ value: c, label: categorias[c] }))]}
        />
        <div>
          <label htmlFor="filtro-cidade" className="sr-only">
            Filtrar por cidade
          </label>
          <select
            id="filtro-cidade"
            value={cidade}
            onChange={(e) => atualizar({ cidade: e.target.value })}
            className="min-h-11 w-full rounded-full border border-primary/18 bg-white px-4 text-sm font-extrabold hover:border-primary"
          >
            <option value="">Todas as cidades</option>
            {cidades.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-10" aria-live="polite" aria-busy={lista.isFetching}>
        {lista.isPending ? (
          <CardGridSkeleton itens={6} />
        ) : lista.isError ? (
          <ErrorState error={lista.error} onRetry={() => lista.refetch()} />
        ) : lista.data.itens.length === 0 ? (
          <EmptyState
            icon="flag"
            title="Nenhuma campanha encontrada"
            description="Não há campanhas ativas com esses filtros agora."
            action={
              (categoria || cidade) && (
                <Button variant="secondary" onClick={() => atualizar({ categoria: "", cidade: "" })}>
                  Limpar filtros
                </Button>
              )
            }
          />
        ) : (
          <>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {lista.data.itens.map((c, i) => (
                <Reveal key={c.id} delay={(i % 3) * 0.06}>
                  <CampaignCard campanha={c} destinoApoio={destinoApoio(c.id)} />
                </Reveal>
              ))}
            </div>
            <Pagination
              pagina={lista.data.pagina}
              totalPaginas={lista.data.totalPaginas}
              totalItens={lista.data.totalItens}
              carregando={lista.isFetching}
              onChange={(p) => atualizar({ pagina: String(p) })}
            />
          </>
        )}
      </div>
    </div>
  );
}
