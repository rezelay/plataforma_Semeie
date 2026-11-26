import { useState } from "react";
import { mensagemDeErro } from "@/api/client";
import { adminApi } from "@/api/endpoints";
import { chaves, useAcao, useLista } from "@/api/queries";
import type { Organizacao, StatusOrganizacao } from "@/api/types";
import { PageHeader } from "@/components/layout/Brand";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/Modal";
import { DataTable, FilterChips, Pagination } from "@/components/ui/Navigation";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/States";
import { formatarData, formatarDocumento } from "@/lib/format";
import { categorias, statusOrganizacao } from "@/lib/labels";
import { useTitle } from "@/lib/useTitle";

/** RF10/RF11: todas as organizações, com filtro por status e desativação. */
export function AdminOrganizationsPage() {
  useTitle("Organizações");
  const [status, setStatus] = useState<StatusOrganizacao | "">("");
  const [cidade, setCidade] = useState("");
  const [pagina, setPagina] = useState(1);
  const [alvo, setAlvo] = useState<Organizacao | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const lista = useLista([...chaves.admin, "organizacoes", { status, cidade, pagina }], () =>
    adminApi.organizacoes({ status: status || undefined, cidade: cidade || undefined, pagina, tamanhoPagina: 10 }),
  );
  const desativar = useAcao((id: string) => adminApi.desativarOrganizacao(id), {
    sucesso: "Organização desativada. Ela deixa de receber doações (RN01).",
    invalidar: [chaves.admin],
    toastErro: false,
    onSuccess: () => setAlvo(null),
  });

  return (
    <>
      <PageHeader
        eyebrow="Administração"
        title={
          <>
            Organizações <em>parceiras.</em>
          </>
        }
        description="Todas as organizações cadastradas, em qualquer situação."
      />
      <div className="mb-5 grid gap-3 lg:grid-cols-[1fr_260px] lg:items-center">
        <FilterChips<StatusOrganizacao | "">
          label="Filtrar por situação"
          value={status}
          onChange={(v) => {
            setStatus(v);
            setPagina(1);
          }}
          options={[
            { value: "", label: "Todas" },
            ...(Object.keys(statusOrganizacao) as StatusOrganizacao[]).map((s) => ({ value: s, label: statusOrganizacao[s].rotulo })),
          ]}
        />
        <div>
          <label htmlFor="filtro-cidade-org" className="sr-only">
            Filtrar por cidade
          </label>
          <input
            id="filtro-cidade-org"
            type="search"
            placeholder="Filtrar por cidade…"
            value={cidade}
            onChange={(e) => {
              setCidade(e.target.value);
              setPagina(1);
            }}
            className="min-h-11 w-full rounded-full border border-primary/18 bg-white px-4 text-sm font-semibold hover:border-primary"
          />
        </div>
      </div>
      {lista.isPending ? (
        <ListSkeleton />
      ) : lista.isError ? (
        <ErrorState error={lista.error} onRetry={() => lista.refetch()} />
      ) : lista.data.itens.length === 0 ? (
        <EmptyState icon="building" title="Nenhuma organização encontrada" />
      ) : (
        <>
          <DataTable
            caption="Organizações"
            rows={lista.data.itens}
            rowKey={(o) => o.id}
            columns={[
              {
                header: "Organização",
                hideLabelOnMobile: true,
                cell: (o) => (
                  <span className="grid">
                    <strong>{o.nome}</strong>
                    <span className="text-xs text-secondary">{formatarDocumento(o.cnpj)}</span>
                  </span>
                ),
              },
              { header: "Cidade", cell: (o) => o.cidade },
              {
                header: "Aceita",
                cell: (o) => <span className="text-xs">{o.categoriasAceitas.map((c) => categorias[c]).join(", ")}</span>,
              },
              { header: "Cadastro", cell: (o) => formatarData(o.criadoEm) },
              {
                header: "Situação",
                cell: (o) => (
                  <span className="grid gap-1">
                    <Badge tom={statusOrganizacao[o.status].tom}>{statusOrganizacao[o.status].rotulo}</Badge>
                    {o.motivoReprovacao && <span className="max-w-[220px] text-xs text-secondary">{o.motivoReprovacao}</span>}
                  </span>
                ),
              },
              {
                header: "Ações",
                hideLabelOnMobile: true,
                className: "md:text-right",
                cell: (o) =>
                  o.status !== "Desativada" ? (
                    <Button variant="danger" size="sm" onClick={() => setAlvo(o)}>
                      Desativar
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
        title={`Desativar ${alvo?.nome}?`}
        description="A organização deixa de aparecer para doadores e não poderá receber doações nem criar campanhas."
        confirmLabel="Desativar organização"
        variant="danger"
        loading={desativar.isPending}
        error={erro}
        onConfirm={() => alvo && desativar.mutate(alvo.id, { onError: (e) => setErro(mensagemDeErro(e)) })}
      />
    </>
  );
}
