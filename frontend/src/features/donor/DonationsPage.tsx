import { useSearchParams } from "react-router";
import { doacoesApi } from "@/api/endpoints";
import { chaves, useLista } from "@/api/queries";
import type { StatusDoacao } from "@/api/types";
import { PageHeader } from "@/components/layout/Brand";
import { ButtonLink } from "@/components/ui/Button";
import { FilterChips, Pagination } from "@/components/ui/Navigation";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/States";
import { listaStatusDoacao, statusDoacao } from "@/lib/labels";
import { useTitle } from "@/lib/useTitle";
import { DonationList } from "./DonationRow";

/** RF19: doações do doador com filtro por status e paginação. */
export function DonationsPage() {
  useTitle("Minhas doações");
  const [params, setParams] = useSearchParams();
  const status = (params.get("status") ?? "") as StatusDoacao | "";
  const pagina = Number(params.get("pagina") ?? "1") || 1;

  const lista = useLista([...chaves.doacoes, "minhas", { status, pagina }], () =>
    doacoesApi.minhas({ status: status || undefined, pagina, tamanhoPagina: 10 }),
  );

  const mudar = (novoStatus: string, novaPagina = 1) => {
    const p = new URLSearchParams();
    if (novoStatus) p.set("status", novoStatus);
    if (novaPagina > 1) p.set("pagina", String(novaPagina));
    setParams(p, { replace: true });
  };

  return (
    <>
      <PageHeader
        eyebrow="Histórico"
        title={
          <>
            Minhas <em>doações.</em>
          </>
        }
        description="Acompanhe o caminho dos alimentos, do cadastro até a entrega."
        action={
          <ButtonLink to="/doador/doacoes/nova" iconLeft="plus">
            Nova doação
          </ButtonLink>
        }
      />
      <FilterChips
        label="Filtrar doações por status"
        className="mb-5"
        value={status}
        onChange={(v) => mudar(v)}
        options={[
          { value: "" as const, label: "Todas" },
          ...listaStatusDoacao.map((s) => ({ value: s, label: statusDoacao[s].rotulo })),
        ]}
      />
      <div aria-live="polite" aria-busy={lista.isFetching}>
        {lista.isPending ? (
          <ListSkeleton />
        ) : lista.isError ? (
          <ErrorState error={lista.error} onRetry={() => lista.refetch()} />
        ) : lista.data.itens.length === 0 ? (
          <EmptyState
            icon="box"
            title={status ? `Nenhuma doação "${statusDoacao[status].rotulo}"` : "Nada por aqui ainda"}
            description={
              status ? "Tente outro filtro de status." : "Quando você cadastrar uma doação, ela aparece nesta lista."
            }
            action={
              !status && (
                <ButtonLink to="/doador/doacoes/nova" iconLeft="plus">
                  Cadastrar doação
                </ButtonLink>
              )
            }
          />
        ) : (
          <>
            <DonationList doacoes={lista.data.itens} rota={(d) => `/doador/doacoes/${d.id}`} />
            <Pagination
              pagina={lista.data.pagina}
              totalPaginas={lista.data.totalPaginas}
              totalItens={lista.data.totalItens}
              carregando={lista.isFetching}
              onChange={(p) => mudar(status, p)}
            />
          </>
        )}
      </div>
    </>
  );
}
