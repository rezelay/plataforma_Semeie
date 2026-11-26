import { useQueries, useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Link } from "react-router";
import { ApiError } from "@/api/client";
import { campanhasApi, doacoesApi } from "@/api/endpoints";
import { chaves, useMinhaOrganizacao } from "@/api/queries";
import type { StatusDoacao } from "@/api/types";
import { PageHeader } from "@/components/layout/Brand";
import { ButtonLink } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Countdown } from "@/components/ui/Countdown";
import { AnimatedNumber, ProgressBar, Reveal } from "@/components/ui/Motion";
import { ErrorState, Skeleton } from "@/components/ui/States";
import { formatarQuantidade } from "@/lib/format";
import { aguardandoResposta } from "@/lib/doacao";
import { statusDoacao } from "@/lib/labels";
import { useTitle } from "@/lib/useTitle";
import { OrgStatusCard } from "./OrgStatusCard";

const etapas: StatusDoacao[] = ["Cadastrada", "Aceita", "ColetaAgendada", "Coletada", "Entregue", "Cancelada"];
const cores: Record<StatusDoacao, string> = {
  Cadastrada: "bg-track",
  Aceita: "bg-info",
  ColetaAgendada: "bg-warning",
  Coletada: "bg-highlight-strong",
  Entregue: "bg-primary",
  Cancelada: "bg-error",
};

export function OrgDashboardPage() {
  useTitle("Painel da organização");
  const org = useMinhaOrganizacao();
  const semOrganizacao = org.error instanceof ApiError && org.error.status === 404;
  const temOrg = !!org.data;
  const verificada = org.data?.status === "Verificada";

  const contagens = useQueries({
    queries: etapas.map((status) => ({
      queryKey: [...chaves.doacoes, "recebidas", "contagem", status],
      queryFn: () => doacoesApi.recebidas({ status, tamanhoPagina: 1 }),
      enabled: temOrg,
    })),
  });
  const qtd = (s: StatusDoacao) => contagens[etapas.indexOf(s)]?.data?.totalItens ?? 0;
  const total = etapas.reduce((a, s) => a + qtd(s), 0);

  const aguardando = useQuery({
    queryKey: [...chaves.doacoes, "recebidas", { status: "Cadastrada", tamanhoPagina: 5 }],
    queryFn: () => doacoesApi.recebidas({ status: "Cadastrada", tamanhoPagina: 5 }),
    enabled: temOrg,
  });
  const campanhas = useQuery({
    queryKey: [...chaves.campanhas, "minhas", { status: "Ativa", tamanhoPagina: 3 }],
    queryFn: () => campanhasApi.minhas({ status: "Ativa", tamanhoPagina: 3 }),
    enabled: temOrg,
  });

  if (org.isPending) return <Skeleton className="h-40 rounded-[var(--radius-card)]" />;
  if (org.isError && !semOrganizacao) return <ErrorState error={org.error} onRetry={() => org.refetch()} />;

  const metricas = [
    { rotulo: "Aguardando resposta", valor: qtd("Cadastrada"), to: "/organizacao/doacoes?status=Cadastrada" },
    { rotulo: "Coletas a fazer", valor: qtd("Aceita") + qtd("ColetaAgendada"), to: "/organizacao/doacoes?status=ColetaAgendada" },
    { rotulo: "Para confirmar entrega", valor: qtd("Coletada"), to: "/organizacao/doacoes?status=Coletada" },
    { rotulo: "Doações entregues", valor: qtd("Entregue"), to: "/organizacao/doacoes?status=Entregue" },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Área da organização"
        title={
          org.data ? (
            <>
              Olá, <em>{org.data.nome}.</em>
            </>
          ) : (
            <>
              Boas-vindas à <em>Semeie.</em>
            </>
          )
        }
        description="Veja a situação do cadastro e o andamento das doações recebidas."
        action={
          verificada && (
            <ButtonLink to="/organizacao/campanhas/nova" iconLeft="plus">
              Nova campanha
            </ButtonLink>
          )
        }
      />
      <OrgStatusCard organizacao={org.data ?? null} />

      {temOrg && (
        <>
          <section aria-label="Indicadores" className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {metricas.map((m, i) => (
              <Reveal key={m.rotulo} delay={i * 0.06}>
                <Link
                  to={m.to}
                  className="block h-full rounded-[var(--radius-card)] border border-line bg-white p-5 shadow-[var(--shadow-card)] transition hover:-translate-y-1 hover:shadow-[var(--shadow-lift)]"
                >
                  <div className="text-3xl font-extrabold tracking-[-0.04em]">
                    {contagens.some((c) => c.isPending) ? <Skeleton className="h-8 w-12" /> : <AnimatedNumber value={m.valor} />}
                  </div>
                  <p className="mt-1 text-xs font-bold text-secondary">{m.rotulo}</p>
                </Link>
              </Reveal>
            ))}
          </section>

          <div className="mt-6 grid gap-6 xl:grid-cols-[1.3fr_1fr]">
            <Card>
              <CardHeader
                eyebrow="Precisam de resposta em até 24 h"
                title="Doações aguardando você"
                action={
                  <Link to="/organizacao/doacoes" className="text-xs font-extrabold underline underline-offset-4">
                    Ver todas
                  </Link>
                }
              />
              <ul className="mt-4 grid gap-3">
                {aguardando.isPending ? (
                  <Skeleton className="h-16" />
                ) : aguardando.data?.itens.filter(aguardandoResposta).length ? (
                  aguardando.data.itens.filter(aguardandoResposta).map((d) => (
                    <li key={d.id}>
                      <Link
                        to={`/organizacao/doacoes/${d.id}`}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line p-3.5 transition hover:border-primary"
                      >
                        <span className="min-w-0">
                          <strong className="block truncate text-sm">{d.descricao}</strong>
                          <span className="text-xs text-secondary">{formatarQuantidade(d.quantidade, d.unidade)}</span>
                        </span>
                        <Countdown ate={d.prazoRespostaAte!} compact />
                      </Link>
                    </li>
                  ))
                ) : (
                  <p className="text-sm text-secondary">Nenhuma doação aguardando resposta agora.</p>
                )}
              </ul>
            </Card>

            <div className="grid content-start gap-6">
              <Card>
                <CardHeader eyebrow={`${total} no total`} title="Doações por etapa" />
                <div className="mt-5 flex h-3 overflow-hidden rounded-full bg-track" aria-hidden="true">
                  {etapas.map((s) =>
                    qtd(s) ? (
                      <motion.span
                        key={s}
                        className={cores[s]}
                        initial={{ width: 0 }}
                        animate={{ width: `${(qtd(s) / Math.max(total, 1)) * 100}%` }}
                        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                      />
                    ) : null,
                  )}
                </div>
                <ul className="mt-4 grid grid-cols-2 gap-2 text-xs font-bold">
                  {etapas.map((s) => (
                    <li key={s} className="flex items-center gap-2">
                      <span aria-hidden="true" className={`size-2.5 rounded-full ${cores[s]}`} />
                      {statusDoacao[s].rotulo}: {qtd(s)}
                    </li>
                  ))}
                </ul>
              </Card>

              <Card>
                <CardHeader
                  eyebrow="Captação"
                  title="Campanhas ativas"
                  action={
                    <Link to="/organizacao/campanhas" className="text-xs font-extrabold underline underline-offset-4">
                      Gerenciar
                    </Link>
                  }
                />
                <div className="mt-4 grid gap-4">
                  {campanhas.data?.itens.length ? (
                    campanhas.data.itens.map((c) => (
                      <div key={c.id} className="grid gap-1.5">
                        <span className="flex justify-between gap-2 text-sm font-bold">
                          {c.titulo} <span>{Math.round(c.percentualAtingido)}%</span>
                        </span>
                        <ProgressBar value={c.percentualAtingido} label={`Progresso de ${c.titulo}`} className="h-2" />
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-secondary">
                      {verificada ? "Nenhuma campanha ativa." : "Disponível após a verificação."}
                    </p>
                  )}
                </div>
              </Card>
            </div>
          </div>
        </>
      )}
    </>
  );
}
