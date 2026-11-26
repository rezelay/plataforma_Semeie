import { useQueries, useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { campanhasApi, doacoesApi, notificacoesApi } from "@/api/endpoints";
import { chaves } from "@/api/queries";
import type { StatusDoacao } from "@/api/types";
import { useAuth } from "@/auth/AuthContext";
import { PageHeader } from "@/components/layout/Brand";
import { ButtonLink } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Icon, type IconName } from "@/components/ui/Icon";
import { AnimatedNumber, ProgressBar, Reveal } from "@/components/ui/Motion";
import { EmptyState, ErrorState, ListSkeleton, Skeleton } from "@/components/ui/States";
import { formatarQuantidade, tempoRelativo } from "@/lib/format";
import { useTitle } from "@/lib/useTitle";
import { DonationList } from "./DonationRow";

const grupos: { rotulo: string; status: StatusDoacao[]; icone: IconName; cor: string }[] = [
  { rotulo: "Aguardando", status: ["Cadastrada"], icone: "clock", cor: "bg-background" },
  { rotulo: "Em andamento", status: ["Aceita", "ColetaAgendada", "Coletada"], icone: "truck", cor: "bg-highlight/45" },
  { rotulo: "Entregues", status: ["Entregue"], icone: "heart", cor: "bg-success/12" },
  { rotulo: "Canceladas", status: ["Cancelada"], icone: "x_circle", cor: "bg-error/8" },
];
const todosStatus = grupos.flatMap((g) => g.status);

export function DonorDashboardPage() {
  useTitle("Painel do doador");
  const { usuario } = useAuth();

  // Um total por status (tamanhoPagina=1 devolve só a contagem que precisamos).
  const contagens = useQueries({
    queries: todosStatus.map((status) => ({
      queryKey: [...chaves.doacoes, "minhas", "contagem", status],
      queryFn: () => doacoesApi.minhas({ status, tamanhoPagina: 1 }),
    })),
  });
  const total = (s: StatusDoacao) => contagens[todosStatus.indexOf(s)]?.data?.totalItens ?? 0;
  const carregandoContagem = contagens.some((c) => c.isPending);

  const recentes = useQuery({
    queryKey: [...chaves.doacoes, "minhas", { pagina: 1, tamanhoPagina: 5 }],
    queryFn: () => doacoesApi.minhas({ tamanhoPagina: 5 }),
  });
  const campanhas = useQuery({
    queryKey: [...chaves.campanhas, "ativas", { cidade: usuario?.cidade, tamanhoPagina: 3 }],
    queryFn: () => campanhasApi.listarAtivas({ cidade: usuario?.cidade, tamanhoPagina: 3 }),
  });
  const avisos = useQuery({
    queryKey: [...chaves.notificacoes, "lista", { tamanhoPagina: 4 }],
    queryFn: () => notificacoesApi.listar({ tamanhoPagina: 4 }),
  });

  const primeiroNome = usuario?.nome.split(" ")[0] ?? "";

  return (
    <>
      <PageHeader
        eyebrow="Área do doador"
        title={
          <>
            Olá, <em>{primeiroNome}.</em>
          </>
        }
        description="Acompanhe suas doações, escolha destinos e veja campanhas da sua cidade."
        action={
          <ButtonLink to="/doador/doacoes/nova" size="lg" iconLeft="plus">
            Nova doação
          </ButtonLink>
        }
      />

      <section aria-label="Resumo das doações" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {grupos.map((g, i) => {
          const valor = g.status.reduce((acc, s) => acc + total(s), 0);
          return (
            <Reveal key={g.rotulo} delay={i * 0.06}>
              <Link
                to={`/doador/doacoes${g.status.length === 1 ? `?status=${g.status[0]}` : ""}`}
                className="block h-full rounded-[var(--radius-card)] border border-line bg-white p-5 shadow-[var(--shadow-card)] transition hover:-translate-y-1 hover:shadow-[var(--shadow-lift)]"
              >
                <span className={`grid size-10 place-items-center rounded-xl ${g.cor}`}>
                  <Icon name={g.icone} size={19} />
                </span>
                <div className="mt-4 text-3xl font-extrabold tracking-[-0.04em]">
                  {carregandoContagem ? <Skeleton className="h-8 w-12" /> : <AnimatedNumber value={valor} />}
                </div>
                <p className="mt-1 text-xs font-bold text-secondary">{g.rotulo}</p>
              </Link>
            </Reveal>
          );
        })}
      </section>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <section aria-labelledby="titulo-recentes">
          <div className="mb-4 flex items-end justify-between gap-3">
            <h2 id="titulo-recentes" className="text-xl font-extrabold tracking-[-0.02em]">
              Doações recentes
            </h2>
            <Link to="/doador/doacoes" className="text-sm font-extrabold underline underline-offset-4">
              Ver todas
            </Link>
          </div>
          {recentes.isPending ? (
            <ListSkeleton linhas={3} />
          ) : recentes.isError ? (
            <ErrorState error={recentes.error} onRetry={() => recentes.refetch()} />
          ) : recentes.data.itens.length === 0 ? (
            <EmptyState
              icon="box"
              title="Você ainda não cadastrou doações"
              description="Comece informando o alimento, a quantidade e a validade. Depois você escolhe quem vai receber."
              action={
                <ButtonLink to="/doador/doacoes/nova" iconLeft="plus">
                  Cadastrar a primeira
                </ButtonLink>
              }
            />
          ) : (
            <DonationList doacoes={recentes.data.itens} rota={(d) => `/doador/doacoes/${d.id}`} />
          )}
        </section>

        <div className="grid content-start gap-6">
          <Card>
            <CardHeader
              eyebrow={`Em ${usuario?.cidade}`}
              title="Campanhas perto de você"
              action={
                <Link to="/campanhas" className="text-xs font-extrabold underline underline-offset-4">
                  Todas
                </Link>
              }
            />
            <div className="mt-4 grid gap-4">
              {campanhas.isPending ? (
                <Skeleton className="h-20" />
              ) : campanhas.data?.itens.length ? (
                campanhas.data.itens.map((c) => (
                  <Link key={c.id} to={`/campanhas/${c.id}`} className="group grid gap-2 rounded-xl p-2 -m-2 hover:bg-background">
                    <span className="flex items-center justify-between gap-2">
                      <strong className="text-sm group-hover:underline">{c.titulo}</strong>
                      <span className="text-xs font-extrabold">{Math.round(c.percentualAtingido)}%</span>
                    </span>
                    <ProgressBar value={c.percentualAtingido} label={`Progresso de ${c.titulo}`} className="h-2" />
                    <span className="text-xs text-secondary">
                      {formatarQuantidade(c.quantidadeArrecadada, c.unidade)} de {formatarQuantidade(c.meta, c.unidade)}
                    </span>
                  </Link>
                ))
              ) : (
                <p className="text-sm text-secondary">Nenhuma campanha ativa na sua cidade agora.</p>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader
              eyebrow="Avisos"
              title="Últimas notificações"
              action={
                <Link to="/doador/notificacoes" className="text-xs font-extrabold underline underline-offset-4">
                  Ver todas
                </Link>
              }
            />
            <ul className="mt-4 grid gap-3">
              {avisos.isPending ? (
                <Skeleton className="h-16" />
              ) : avisos.data?.itens.length ? (
                avisos.data.itens.map((n) => (
                  <li key={n.id} className="flex gap-3">
                    <span
                      aria-hidden="true"
                      className={`mt-1.5 size-2 shrink-0 rounded-full ${n.lida ? "bg-track" : "bg-accent"}`}
                    />
                    <div>
                      <p className="text-sm leading-6">{n.mensagem}</p>
                      <p className="text-xs text-secondary">
                        {tempoRelativo(n.criadoEm)}
                        {!n.lida && " · não lida"}
                      </p>
                    </div>
                  </li>
                ))
              ) : (
                <p className="text-sm text-secondary">Nenhuma notificação ainda.</p>
              )}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
