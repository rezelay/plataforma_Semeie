import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { mensagemDeErro } from "@/api/client";
import { doacoesApi } from "@/api/endpoints";
import { chaves, useAcao, useCampanha, useDoacao, useOrganizacao } from "@/api/queries";
import type { Doacao, PerfilUsuario } from "@/api/types";
import { useAuth } from "@/auth/AuthContext";
import { PageHeader } from "@/components/layout/Brand";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Badge, Card, CardHeader, DescriptionList } from "@/components/ui/Card";
import { Countdown } from "@/components/ui/Countdown";
import { FormAlert } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { ConfirmDialog } from "@/components/ui/Modal";
import { ErrorState, Skeleton } from "@/components/ui/States";
import { DonationTimeline } from "@/components/ui/Timeline";
import { aguardandoResposta, antesDaColeta, prazoExpirado } from "@/lib/doacao";
import { codigoCurto, formatarData, formatarDataHora, formatarQuantidade } from "@/lib/format";
import { categorias, statusDoacao } from "@/lib/labels";
import { useTitle } from "@/lib/useTitle";
import { OrgDonationActions, ScheduleForm } from "../shared/DonationActions";
import { DestinationPicker } from "./DestinationPicker";

const voltarPara: Record<PerfilUsuario, { to: string; label: string }> = {
  Doador: { to: "/doador/doacoes", label: "Minhas doações" },
  Organizacao: { to: "/organizacao/doacoes", label: "Doações recebidas" },
  Administrador: { to: "/admin/doacoes", label: "Todas as doações" },
};

function OrganizacaoDestino({ doacao }: { doacao: Doacao }) {
  const org = useOrganizacao(doacao.organizacaoId);
  const campanha = useCampanha(doacao.campanhaId ?? undefined);
  if (!doacao.organizacaoId) return null;
  return (
    <Card>
      <CardHeader eyebrow="Destino" title={org.data?.nome ?? (org.isPending ? "Carregando…" : "Organização")} />
      {org.data && (
        <DescriptionList
          className="mt-4"
          itens={[
            { rotulo: "Endereço", valor: `${org.data.endereco} · ${org.data.cidade}`, largo: true },
            { rotulo: "Contato", valor: org.data.contato },
            ...(campanha.data
              ? [{ rotulo: "Campanha", valor: <Link className="underline" to={`/campanhas/${campanha.data.id}`}>{campanha.data.titulo}</Link> }]
              : []),
          ]}
        />
      )}
      {org.isError && <p className="mt-3 text-sm text-secondary">Não foi possível carregar os dados da organização.</p>}
    </Card>
  );
}

/** Painel de ações do doador, conforme o status (RF14, RF16, RF18, RN05, RN06, RN08). */
function AcoesDoador({ doacao }: { doacao: Doacao }) {
  const navigate = useNavigate();
  const [cancelando, setCancelando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const cancelar = useAcao((motivo: string) => doacoesApi.cancelar(doacao.id, motivo), {
    sucesso: "Doação cancelada.",
    invalidar: [chaves.doacoes, chaves.notificacoes],
    toastErro: false,
    onSuccess: () => setCancelando(false),
  });

  const precisaDestino = doacao.status === "Cadastrada" && (!doacao.organizacaoId || prazoExpirado(doacao));

  return (
    <>
      {aguardandoResposta(doacao) && <Countdown ate={doacao.prazoRespostaAte!} />}

      {precisaDestino && (
        <Card id="destino" className="scroll-mt-28">
          <CardHeader
            eyebrow={doacao.motivoRecusa ? "Escolha outro destino" : "Próximo passo"}
            title="Quem vai receber sua doação?"
          />
          {doacao.motivoRecusa && (
            <div className="mt-4">
              <FormAlert tom="info">{doacao.motivoRecusa}</FormAlert>
            </div>
          )}
          <p className="mt-2 mb-5 text-sm text-secondary">
            Organizações verificadas da sua cidade que aceitam {categorias[doacao.categoria].toLowerCase()}.
          </p>
          <DestinationPicker doacao={doacao} />
        </Card>
      )}

      {(doacao.status === "Aceita" || doacao.status === "ColetaAgendada") && (
        <Card>
          <CardHeader
            eyebrow="Coleta"
            title={doacao.status === "Aceita" ? "Combine a coleta" : "Precisa mudar o horário?"}
          />
          <p className="mt-2 mb-4 text-sm text-secondary">
            Você ou a organização podem {doacao.status === "Aceita" ? "agendar" : "reagendar"} a retirada.
          </p>
          <ScheduleForm doacao={doacao} />
        </Card>
      )}

      {antesDaColeta(doacao) && (
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" iconLeft="edit" onClick={() => navigate(`/doador/doacoes/${doacao.id}/editar`)}>
            Editar doação
          </Button>
          <Button variant="danger" iconLeft="x_circle" onClick={() => setCancelando(true)}>
            Cancelar doação
          </Button>
        </div>
      )}
      {antesDaColeta(doacao) && (
        <p className="text-xs text-secondary">Edição e cancelamento ficam disponíveis somente antes da coleta (RN08).</p>
      )}

      <ConfirmDialog
        open={cancelando}
        onClose={() => {
          setCancelando(false);
          setErro(null);
        }}
        title="Cancelar esta doação?"
        description="O cancelamento é definitivo e a organização será avisada."
        confirmLabel="Cancelar doação"
        variant="danger"
        loading={cancelar.isPending}
        motivo={{ label: "Motivo", obrigatorio: false, placeholder: "Ex.: os alimentos foram usados em outra ação." }}
        error={erro}
        onConfirm={(m) => cancelar.mutate(m, { onError: (e) => setErro(mensagemDeErro(e)) })}
      />
    </>
  );
}

/** Detalhe da doação: linha do tempo + ações do perfil logado (doador, organização de destino ou admin). */
export function DonationDetailPage() {
  const { id } = useParams();
  const { usuario } = useAuth();
  const { hash } = useLocation();
  const doacao = useDoacao(id);
  const perfil = usuario!.perfil;
  useTitle(doacao.data ? `Doação ${codigoCurto(doacao.data.id)}` : "Doação");

  // Depois de cadastrar, a página abre já no seletor de destino (#destino).
  useEffect(() => {
    if (hash === "#destino" && doacao.data) {
      document.getElementById("destino")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [hash, doacao.data]);

  if (doacao.isPending) {
    return (
      <div role="status" className="grid gap-6">
        <span className="sr-only">Carregando doação…</span>
        <Skeleton className="h-28 w-2/3" />
        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <Skeleton className="h-[460px] rounded-[var(--radius-card)]" />
          <Skeleton className="h-[300px] rounded-[var(--radius-card)]" />
        </div>
      </div>
    );
  }
  if (doacao.isError) {
    return (
      <>
        <PageHeader eyebrow="Detalhe da doação" title="Doação" back={voltarPara[perfil]} />
        <ErrorState error={doacao.error} onRetry={() => doacao.refetch()} />
      </>
    );
  }

  const d = doacao.data;
  const status = statusDoacao[d.status];

  return (
    <>
      <PageHeader
        eyebrow={`Doação ${codigoCurto(d.id)}`}
        back={voltarPara[perfil]}
        title={
          <>
            Acompanhe cada <em>etapa.</em>
          </>
        }
        description={`${formatarQuantidade(d.quantidade, d.unidade)} de ${categorias[d.categoria].toLowerCase()} · ${d.descricao}`}
        action={<Badge tom={status.tom} className="px-3.5 py-2 text-sm">{status.rotulo}</Badge>}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,1fr)]">
        <div className="grid content-start gap-6">
          {perfil === "Doador" && <AcoesDoador doacao={d} />}
          {perfil === "Organizacao" && (
            <Card data-testid="acoes-organizacao">
              <CardHeader eyebrow="Sua ação" title="Próximo passo" />
              {aguardandoResposta(d) && <Countdown ate={d.prazoRespostaAte!} className="mt-4" />}
              <div className="mt-5">
                <OrgDonationActions doacao={d} />
              </div>
              {d.status === "Entregue" && (
                <p className="mt-2 flex items-center gap-2 text-sm font-bold text-[#1f5c23]">
                  <Icon name="heart" size={18} /> Entrega confirmada. Obrigado!
                </p>
              )}
            </Card>
          )}

          <Card>
            <CardHeader eyebrow="Status atual" title={status.rotulo} />
            <div className="mt-6">
              <DonationTimeline doacao={d} />
            </div>
          </Card>
        </div>

        <div className="grid content-start gap-6">
          <Card>
            <CardHeader eyebrow="Alimento" title={d.descricao} />
            <DescriptionList
              className="mt-5"
              itens={[
                { rotulo: "Categoria", valor: categorias[d.categoria] },
                { rotulo: "Quantidade", valor: formatarQuantidade(d.quantidade, d.unidade) },
                { rotulo: "Validade", valor: formatarData(d.dataValidade) },
                { rotulo: "Perecível", valor: d.perecivel ? "Sim" : "Não" },
                ...(d.preparadoEm
                  ? [
                      { rotulo: "Preparado em", valor: formatarDataHora(d.preparadoEm) },
                      { rotulo: "Exposto em vitrine", valor: d.expostoEmVitrine ? "Sim" : "Não" },
                    ]
                  : []),
                { rotulo: "Endereço de coleta", valor: d.enderecoColeta, largo: true },
                ...(d.coletaAgendadaPara ? [{ rotulo: "Coleta agendada", valor: formatarDataHora(d.coletaAgendadaPara) }] : []),
                { rotulo: "Cadastrada em", valor: formatarDataHora(d.criadoEm) },
              ]}
            />
            {d.motivoCancelamento && (
              <div className="mt-5">
                <FormAlert>Motivo do cancelamento: {d.motivoCancelamento}</FormAlert>
              </div>
            )}
          </Card>
          {perfil !== "Organizacao" && <OrganizacaoDestino doacao={d} />}
          {perfil === "Doador" && d.status === "Cadastrada" && !d.organizacaoId && (
            <Card className="bg-highlight/25">
              <p className="text-sm font-bold">Prefere apoiar uma campanha?</p>
              <p className="mt-1 text-sm text-secondary">
                Vincule esta doação a uma campanha ativa da mesma categoria e unidade.
              </p>
              <ButtonLink to={`/campanhas`} variant="secondary" size="sm" icon="arrow" className="mt-4">
                Ver campanhas
              </ButtonLink>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
