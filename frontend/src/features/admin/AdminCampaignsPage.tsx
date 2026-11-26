import { useState } from "react";
import { Link } from "react-router";
import { mensagemDeErro } from "@/api/client";
import { adminApi } from "@/api/endpoints";
import { chaves, useAcao, useLista } from "@/api/queries";
import type { Campanha, StatusCampanha } from "@/api/types";
import { PageHeader } from "@/components/layout/Brand";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/Modal";
import { ProgressBar } from "@/components/ui/Motion";
import { DataTable, FilterChips, Pagination } from "@/components/ui/Navigation";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/States";
import { formatarData, formatarQuantidade } from "@/lib/format";
import { categorias, statusCampanha } from "@/lib/labels";
import { useTitle } from "@/lib/useTitle";

/** RF27: todas as campanhas; cancelar as que violam regras da plataforma, com motivo. */
export function AdminCampaignsPage() {
  useTitle("Todas as campanhas");
  const [status, setStatus] = useState<StatusCampanha | "">("");
  const [pagina, setPagina] = useState(1);
  const [alvo, setAlvo] = useState<Campanha | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const lista = useLista([...chaves.admin, "campanhas", { status, pagina }], () =>
    adminApi.campanhas({ status: status || undefined, pagina, tamanhoPagina: 10 }),
  );
  const cancelar = useAcao(({ id, motivo }: { id: string; motivo: string }) => adminApi.cancelarCampanha(id, motivo), {
    sucesso: "Campanha cancelada.",
    invalidar: [chaves.admin, chaves.campanhas],
    toastErro: false,
    onSuccess: () => setAlvo(null),
  });

  return (
    <>
      <PageHeader
        eyebrow="Administração"
        title={
          <>
            Todas as <em>campanhas.</em>
          </>
        }
        description="Acompanhe as campanhas e cancele as que violarem as regras da plataforma."
      />
      <FilterChips<StatusCampanha | "">
        label="Filtrar por status"
        className="mb-5"
        value={status}
        onChange={(v) => {
          setStatus(v);
          setPagina(1);
        }}
        options={[
          { value: "", label: "Todas" },
          { value: "Ativa", label: "Ativas" },
          { value: "Encerrada", label: "Encerradas" },
          { value: "Cancelada", label: "Canceladas" },
        ]}
      />
      {lista.isPending ? (
        <ListSkeleton />
      ) : lista.isError ? (
        <ErrorState error={lista.error} onRetry={() => lista.refetch()} />
      ) : lista.data.itens.length === 0 ? (
        <EmptyState icon="flag" title="Nenhuma campanha encontrada" />
      ) : (
        <>
          <DataTable
            caption="Campanhas"
            rows={lista.data.itens}
            rowKey={(c) => c.id}
            columns={[
              {
                header: "Campanha",
                hideLabelOnMobile: true,
                cell: (c) => (
                  <span className="grid">
                    <Link to={`/campanhas/${c.id}`} className="font-extrabold hover:underline">
                      {c.titulo}
                    </Link>
                    <span className="text-xs text-secondary">
                      {c.organizacaoNome ?? "—"} · {categorias[c.categoria]} · {c.cidade}
                    </span>
                  </span>
                ),
              },
              {
                header: "Progresso",
                cell: (c) => (
                  <span className="grid min-w-[160px] gap-1.5">
                    <ProgressBar value={c.percentualAtingido} label={`Progresso de ${c.titulo}`} className="h-2" />
                    <span className="text-xs">
                      {formatarQuantidade(c.quantidadeArrecadada, c.unidade)} / {formatarQuantidade(c.meta, c.unidade)}
                    </span>
                  </span>
                ),
              },
              { header: "Término", cell: (c) => formatarData(c.dataTermino) },
              {
                header: "Situação",
                cell: (c) => (
                  <span className="grid gap-1">
                    <Badge tom={statusCampanha[c.status].tom}>{statusCampanha[c.status].rotulo}</Badge>
                    {c.motivoCancelamento && <span className="max-w-[220px] text-xs text-secondary">{c.motivoCancelamento}</span>}
                  </span>
                ),
              },
              {
                header: "Ações",
                hideLabelOnMobile: true,
                className: "md:text-right",
                cell: (c) =>
                  c.status !== "Cancelada" ? (
                    <Button variant="danger" size="sm" onClick={() => setAlvo(c)}>
                      Cancelar
                    </Button>
                  ) : (
                    <span className="text-xs text-secondary">—</span>
                  ),
              },
            ]}
          />
          <Pagination
            pagina={lista.data.pagina}
            totalPaginas={lista.data.totalPaginas}
            totalItens={lista.data.totalItens}
            carregando={lista.isFetching}
            onChange={setPagina}
          />
        </>
      )}
      <ConfirmDialog
        open={!!alvo}
        onClose={() => {
          setAlvo(null);
          setErro(null);
        }}
        title={`Cancelar "${alvo?.titulo}"?`}
        description="A campanha sai da lista pública e não recebe novas doações. A organização verá o motivo."
        confirmLabel="Cancelar campanha"
        variant="danger"
        loading={cancelar.isPending}
        motivo={{ label: "Motivo do cancelamento", obrigatorio: true, placeholder: "Qual regra da plataforma foi violada?" }}
        error={erro}
        onConfirm={(motivo) => alvo && cancelar.mutate({ id: alvo.id, motivo }, { onError: (e) => setErro(mensagemDeErro(e)) })}
      />
    </>
  );
}
