import { useState } from "react";
import { adminApi } from "@/api/endpoints";
import { chaves, useLista } from "@/api/queries";
import type { StatusDoacao } from "@/api/types";
import { PageHeader } from "@/components/layout/Brand";
import { FilterChips, Pagination } from "@/components/ui/Navigation";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/States";
import { listaStatusDoacao, statusDoacao } from "@/lib/labels";
import { useTitle } from "@/lib/useTitle";
import { DonationList } from "../donor/DonationRow";

/** RF27: todas as doações, com filtro por status. */
export function AdminDonationsPage() {
  useTitle("Todas as doações");
  const [status, setStatus] = useState<StatusDoacao | "">("");
  const [pagina, setPagina] = useState(1);
  const lista = useLista([...chaves.admin, "doacoes", { status, pagina }], () =>
    adminApi.doacoes({ status: status || undefined, pagina, tamanhoPagina: 10 }),
  );
  return (
    <>
      <PageHeader
        eyebrow="Administração"
        title={
          <>
            Todas as <em>doações.</em>
          </>
        }
        description="Visão completa das doações da plataforma, para acompanhamento e auditoria."
      />
      <FilterChips<StatusDoacao | "">
        label="Filtrar por status"
        className="mb-5"
        value={status}
        onChange={(v) => {
          setStatus(v);
          setPagina(1);
        }}
        options={[{ value: "", label: "Todas" }, ...listaStatusDoacao.map((s) => ({ value: s, label: statusDoacao[s].rotulo }))]}
      />
      {lista.isPending ? (
        <ListSkeleton />
      ) : lista.isError ? (
        <ErrorState error={lista.error} onRetry={() => lista.refetch()} />
      ) : lista.data.itens.length === 0 ? (
        <EmptyState icon="box" title="Nenhuma doação encontrada" />
      ) : (
        <>
          <DonationList doacoes={lista.data.itens} rota={(d) => `/admin/doacoes/${d.id}`} />
          <Pagination
            pagina={lista.data.pagina}
            totalPaginas={lista.data.totalPaginas}
            totalItens={lista.data.totalItens}
            carregando={lista.isFetching}
            onChange={setPagina}
          />
        </>
      )}
    </>
  );
}
