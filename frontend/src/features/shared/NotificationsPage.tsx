import { useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { mensagemDeErro } from "@/api/client";
import { notificacoesApi } from "@/api/endpoints";
import { chaves, useLista } from "@/api/queries";
import type { Notificacao } from "@/api/types";
import { useAuth } from "@/auth/AuthContext";
import { PageHeader } from "@/components/layout/Brand";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { listaCascata } from "@/components/ui/motionVariants";
import { FilterChips, Pagination } from "@/components/ui/Navigation";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/States";
import { formatarDataHora, tempoRelativo } from "@/lib/format";
import { cn } from "@/lib/forms";
import { useTitle } from "@/lib/useTitle";

type Filtro = "todas" | "naoLidas";

/** RF20: avisos de cada mudança de status. Abrir um aviso o marca como lido. */
export function NotificationsPage() {
  useTitle("Notificações");
  const { usuario } = useAuth();
  const qc = useQueryClient();
  const [filtro, setFiltro] = useState<Filtro>("todas");
  const [pagina, setPagina] = useState(1);
  const [marcandoTodas, setMarcandoTodas] = useState(false);
  const base = usuario?.perfil === "Organizacao" ? "/organizacao" : "/doador";

  const lista = useLista([...chaves.notificacoes, "lista", { filtro, pagina }], () =>
    notificacoesApi.listar({ apenasNaoLidas: filtro === "naoLidas", pagina, tamanhoPagina: 10 }),
  );

  const marcar = async (n: Notificacao) => {
    if (n.lida) return;
    try {
      await notificacoesApi.marcarComoLida(n.id);
      await qc.invalidateQueries({ queryKey: chaves.notificacoes });
    } catch (e) {
      toast.error(mensagemDeErro(e));
    }
  };

  const marcarVisiveis = async () => {
    const naoLidas = lista.data?.itens.filter((n) => !n.lida) ?? [];
    if (naoLidas.length === 0) return;
    setMarcandoTodas(true);
    try {
      // A API marca uma por vez; marcamos as desta página.
      await Promise.all(naoLidas.map((n) => notificacoesApi.marcarComoLida(n.id)));
      await qc.invalidateQueries({ queryKey: chaves.notificacoes });
      toast.success("Notificações marcadas como lidas.");
    } catch (e) {
      toast.error(mensagemDeErro(e));
    } finally {
      setMarcandoTodas(false);
    }
  };

  const temNaoLidas = lista.data?.itens.some((n) => !n.lida);

  return (
    <>
      <PageHeader
        eyebrow="Central de avisos"
        title={
          <>
            Suas <em>notificações.</em>
          </>
        }
        description="Cada mudança de status das doações gera um aviso aqui."
        action={
          temNaoLidas && (
            <Button variant="secondary" iconLeft="check" onClick={marcarVisiveis} loading={marcandoTodas}>
              Marcar página como lida
            </Button>
          )
        }
      />
      <FilterChips<Filtro>
        label="Filtrar notificações"
        className="mb-5"
        value={filtro}
        onChange={(f) => {
          setFiltro(f);
          setPagina(1);
        }}
        options={[
          { value: "todas", label: "Todas" },
          { value: "naoLidas", label: "Não lidas" },
        ]}
      />
      {lista.isPending ? (
        <ListSkeleton />
      ) : lista.isError ? (
        <ErrorState error={lista.error} onRetry={() => lista.refetch()} />
      ) : lista.data.itens.length === 0 ? (
        <EmptyState
          icon="bell"
          title={filtro === "naoLidas" ? "Tudo em dia!" : "Nenhuma notificação ainda"}
          description="Quando houver novidades sobre suas doações, elas aparecem aqui."
        />
      ) : (
        <>
          <motion.ul variants={listaCascata.container} initial="hidden" animate="show" className="grid gap-3">
            {lista.data.itens.map((n) => (
              <motion.li
                key={n.id}
                variants={listaCascata.item}
                className={cn(
                  "relative grid grid-cols-[auto_1fr] gap-4 rounded-[var(--radius-card)] border p-5 transition",
                  n.lida ? "border-line bg-white" : "border-primary/25 bg-highlight/15",
                )}
              >
                <span
                  className={cn("grid size-10 place-items-center rounded-full", n.lida ? "bg-background" : "bg-highlight")}
                >
                  <Icon name="bell" size={18} />
                </span>
                <div className="min-w-0">
                  <p className={cn("text-sm leading-6", !n.lida && "font-bold")}>
                    {!n.lida && <span className="sr-only">Não lida: </span>}
                    {n.mensagem}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-secondary">
                    <time dateTime={n.criadoEm} title={formatarDataHora(n.criadoEm)}>
                      {tempoRelativo(n.criadoEm)}
                    </time>
                    {n.doacaoId && (
                      <Link
                        to={`${base}/doacoes/${n.doacaoId}`}
                        onClick={() => marcar(n)}
                        className="font-extrabold text-primary underline underline-offset-4"
                      >
                        Ver doação
                      </Link>
                    )}
                    {!n.lida && (
                      <button type="button" onClick={() => marcar(n)} className="font-extrabold text-primary hover:underline">
                        Marcar como lida
                      </button>
                    )}
                  </div>
                </div>
              </motion.li>
            ))}
          </motion.ul>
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
