import { motion } from "framer-motion";
import { useState } from "react";
import { Link } from "react-router";
import { mensagemDeErro } from "@/api/client";
import { campanhasApi } from "@/api/endpoints";
import { chaves, useAcao, useLista, useMinhaOrganizacao } from "@/api/queries";
import type { Campanha, StatusCampanha } from "@/api/types";
import { PageHeader } from "@/components/layout/Brand";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Card";
import { FormAlert } from "@/components/ui/Field";
import { ConfirmDialog } from "@/components/ui/Modal";
import { ProgressBar } from "@/components/ui/Motion";
import { listaCascata } from "@/components/ui/motionVariants";
import { FilterChips, Pagination } from "@/components/ui/Navigation";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/States";
import { formatarData, formatarQuantidade } from "@/lib/format";
import { categorias, statusCampanha } from "@/lib/labels";
import { useTitle } from "@/lib/useTitle";

/** RF21, RF22 e RF25: campanhas da organização com progresso, edição e encerramento. */
export function OrgCampaignsPage() {
  useTitle("Minhas campanhas");
  const org = useMinhaOrganizacao();
  const verificada = org.data?.status === "Verificada";
  const [status, setStatus] = useState<StatusCampanha | "">("");
  const [pagina, setPagina] = useState(1);
  const [encerrando, setEncerrando] = useState<Campanha | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const lista = useLista(
    [...chaves.campanhas, "minhas", { status, pagina }],
    () => campanhasApi.minhas({ status: status || undefined, pagina, tamanhoPagina: 10 }),
    !!org.data,
  );
  const encerrar = useAcao((id: string) => campanhasApi.encerrar(id), {
    sucesso: "Campanha encerrada.",
    invalidar: [chaves.campanhas],
    toastErro: false,
    onSuccess: () => setEncerrando(null),
  });

  return (
    <>
      <PageHeader
        eyebrow="Captação"
        title={
          <>
            Minhas <em>campanhas.</em>
          </>
        }
        description="Defina metas, acompanhe o progresso e mobilize a comunidade."
        action={
          verificada && (
            <ButtonLink to="/organizacao/campanhas/nova" iconLeft="plus">
              Nova campanha
            </ButtonLink>
          )
        }
      />
      {org.data && !verificada && (
        <div className="mb-5">
          <FormAlert tom="info">Somente organizações verificadas criam campanhas (RN01).</FormAlert>
        </div>
      )}
      <FilterChips<StatusCampanha | "">
        label="Filtrar campanhas por status"
        className="mb-5"
        value={status}
        onChange={(s) => {
          setStatus(s);
          setPagina(1);
        }}
        options={[
          { value: "", label: "Todas" },
          { value: "Ativa", label: "Ativas" },
          { value: "Encerrada", label: "Encerradas" },
          { value: "Cancelada", label: "Canceladas" },
        ]}
      />
      {org.isPending || (org.data && lista.isPending) ? (
        <ListSkeleton linhas={3} />
      ) : !org.data ? (
        <EmptyState
          icon="building"
          title="Cadastre sua organização primeiro"
          action={<Link to="/organizacao/cadastro" className="text-sm font-extrabold underline">Cadastrar organização</Link>}
        />
      ) : lista.isError ? (
        <ErrorState error={lista.error} onRetry={() => lista.refetch()} />
      ) : lista.data!.itens.length === 0 ? (
        <EmptyState
          icon="flag"
          title="Nenhuma campanha ainda"
          description="Campanhas ajudam doadores a saber exatamente do que vocês precisam."
          action={
            verificada && (
              <ButtonLink to="/organizacao/campanhas/nova" iconLeft="plus">
                Criar campanha
              </ButtonLink>
            )
          }
        />
      ) : (
        <>
          <motion.ul variants={listaCascata.container} initial="hidden" animate="show" className="grid gap-4">
            {lista.data!.itens.map((c) => {
              const st = statusCampanha[c.status];
              return (
                <motion.li
                  key={c.id}
                  variants={listaCascata.item}
                  className="grid gap-5 rounded-[var(--radius-card)] border border-line bg-white p-5 shadow-[var(--shadow-card)] md:grid-cols-[1.2fr_1fr_auto] md:items-center sm:p-6"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tom={st.tom}>{st.rotulo}</Badge>
                      <span className="text-xs font-semibold text-secondary">
                        {categorias[c.categoria]} · {c.cidade}
                      </span>
                    </div>
                    <h3 className="mt-2 text-lg font-extrabold">
                      <Link to={`/campanhas/${c.id}`} className="hover:underline">
                        {c.titulo}
                      </Link>
                    </h3>
                    <p className="text-xs text-secondary">Termina em {formatarData(c.dataTermino)}</p>
                    {c.motivoCancelamento && (
                      <p className="mt-2 text-xs font-bold text-error">Cancelada pela administração: {c.motivoCancelamento}</p>
                    )}
                  </div>
                  <div>
                    <div className="mb-2 flex justify-between gap-3 text-xs">
                      <b>
                        {formatarQuantidade(c.quantidadeArrecadada, c.unidade)} de {formatarQuantidade(c.meta, c.unidade)}
                      </b>
                      <span className="font-extrabold">{Math.round(c.percentualAtingido)}%</span>
                    </div>
                    <ProgressBar value={c.percentualAtingido} label={`Progresso de ${c.titulo}`} />
                  </div>
                  <div className="flex flex-wrap gap-2 md:justify-end">
                    {c.status === "Ativa" && verificada && (
                      <>
                        <ButtonLink to={`/organizacao/campanhas/${c.id}/editar`} variant="secondary" size="sm" iconLeft="edit">
                          Editar
                        </ButtonLink>
                        <Button variant="danger" size="sm" onClick={() => setEncerrando(c)}>
                          Encerrar
                        </Button>
                      </>
                    )}
                  </div>
                </motion.li>
              );
            })}
          </motion.ul>
          <Pagination
            pagina={lista.data!.pagina}
            totalPaginas={lista.data!.totalPaginas}
            totalItens={lista.data!.totalItens}
            onChange={setPagina}
          />
        </>
      )}
      <ConfirmDialog
        open={!!encerrando}
        onClose={() => {
          setEncerrando(null);
          setErro(null);
        }}
        title="Encerrar esta campanha?"
        description={`"${encerrando?.titulo}" deixa de aparecer na lista pública e não recebe novas doações. As doações já vinculadas continuam valendo.`}
        confirmLabel="Encerrar campanha"
        variant="danger"
        loading={encerrar.isPending}
        error={erro}
        onConfirm={() => encerrando && encerrar.mutate(encerrando.id, { onError: (e) => setErro(mensagemDeErro(e)) })}
      />
    </>
  );
}
