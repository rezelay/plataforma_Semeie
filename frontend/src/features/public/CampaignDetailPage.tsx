import { useParams } from "react-router";
import { useCampanha } from "@/api/queries";
import { useAuth } from "@/auth/AuthContext";
import { ButtonLink } from "@/components/ui/Button";
import { Badge, Card, DescriptionList } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { AnimatedNumber, ProgressBar } from "@/components/ui/Motion";
import { ErrorState, Skeleton } from "@/components/ui/States";
import { formatarData, formatarNumero, formatarQuantidade, lerData } from "@/lib/format";
import { categorias, statusCampanha, unidades } from "@/lib/labels";
import { useAgora } from "@/lib/useAgora";
import { useTitle } from "@/lib/useTitle";
import { useDestinoApoio, imagemDaCategoria } from "./campaignUtils";

/** RF25: detalhe da campanha com progresso (quantidade e percentual). */
export function CampaignDetailPage() {
  const { id } = useParams();
  const campanha = useCampanha(id);
  const { usuario } = useAuth();
  const destinoApoio = useDestinoApoio();
  const agora = useAgora();
  useTitle(campanha.data?.titulo ?? "Campanha");

  if (campanha.isPending) {
    return (
      <div role="status" className="mx-auto grid max-w-[1180px] gap-6 px-5 py-14 lg:grid-cols-[1.4fr_1fr] lg:px-8">
        <span className="sr-only">Carregando campanha…</span>
        <Skeleton className="h-[420px] rounded-[28px]" />
        <Skeleton className="h-[420px] rounded-[28px]" />
      </div>
    );
  }
  if (campanha.isError) {
    return (
      <div className="mx-auto max-w-[900px] px-5 py-14">
        <ErrorState error={campanha.error} onRetry={() => campanha.refetch()} />
      </div>
    );
  }

  const c = campanha.data;
  const pct = Math.min(100, c.percentualAtingido);
  const falta = Math.max(0, c.meta - c.quantidadeArrecadada);
  const dias = Math.ceil((lerData(c.dataTermino).getTime() - agora) / 86_400_000) + 1;
  const aberta = c.status === "Ativa" && dias > 0 && pct < 100;
  const status = statusCampanha[c.status];

  return (
    <div className="mx-auto max-w-[1180px] px-5 py-12 lg:px-8 lg:py-16">
      <ButtonLink to="/campanhas" variant="ghost" size="sm" iconLeft="arrowLeft" className="-ml-3 mb-6">
        Todas as campanhas
      </ButtonLink>
      <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr]">
        <div>
          <div className="relative overflow-hidden rounded-[28px]">
            <img src={imagemDaCategoria(c.categoria)} alt="" className="h-[300px] w-full object-cover sm:h-[400px]" />
            <span className="absolute top-5 left-5 rounded-full bg-white/95 px-3 py-1.5 text-[0.7rem] font-extrabold tracking-[0.08em] uppercase">
              {categorias[c.categoria]}
            </span>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Badge tom={status.tom}>{status.rotulo}</Badge>
            {c.organizacaoNome && (
              <span className="flex items-center gap-1.5 text-sm font-bold">
                <Icon name="building" size={16} /> {c.organizacaoNome}
              </span>
            )}
          </div>
          <h1 className="mt-4 text-[clamp(2rem,4.4vw,3.2rem)] leading-[1.05] font-extrabold tracking-[-0.05em] text-balance">
            {c.titulo}
          </h1>
          <p className="mt-5 max-w-[680px] text-[1.02rem] leading-8 whitespace-pre-line text-secondary">{c.descricao}</p>
          {c.motivoCancelamento && (
            <p className="mt-5 rounded-xl bg-error/7 p-4 text-sm font-bold text-error">
              Campanha cancelada pela administração: {c.motivoCancelamento}
            </p>
          )}
        </div>

        <Card as="aside" className="h-fit lg:sticky lg:top-28">
          <p className="text-xs font-bold text-secondary">Arrecadado até agora</p>
          <p className="mt-1 text-4xl font-extrabold tracking-[-0.05em]">
            <AnimatedNumber value={c.quantidadeArrecadada} />{" "}
            <span className="text-lg text-secondary">{unidades[c.unidade].longa}</span>
          </p>
          <ProgressBar value={pct} label="Progresso da meta" className="mt-5 h-3" />
          <div className="mt-2 flex justify-between text-sm font-bold">
            <span>
              <AnimatedNumber value={Math.round(pct)} />%
            </span>
            <span className="text-secondary">meta: {formatarQuantidade(c.meta, c.unidade)}</span>
          </div>

          <DescriptionList
            className="mt-6 border-t border-line pt-6"
            itens={[
              { rotulo: "Cidade", valor: c.cidade },
              { rotulo: "Termina em", valor: formatarData(c.dataTermino) },
              {
                rotulo: "Falta",
                valor: falta > 0 ? formatarQuantidade(falta, c.unidade) : "Meta atingida 🎉",
              },
              { rotulo: "Prazo", valor: aberta ? `${formatarNumero(dias)} ${dias === 1 ? "dia" : "dias"}` : "Encerrada" },
            ]}
          />

          {aberta ? (
            <>
              {(!usuario || usuario.perfil === "Doador") && (
                <ButtonLink to={destinoApoio(c.id)} size="lg" icon="heart" className="mt-7 w-full">
                  Apoiar esta campanha
                </ButtonLink>
              )}
              <p className="mt-3 text-xs leading-5 text-secondary">
                Sua doação precisa ser de <b>{categorias[c.categoria]}</b>, medida em <b>{unidades[c.unidade].longa}</b>, e
                vai direto para a organização responsável.
              </p>
            </>
          ) : (
            <p className="mt-7 rounded-xl bg-background p-4 text-sm font-bold text-secondary">
              Esta campanha não recebe novas doações (RN11).
            </p>
          )}
        </Card>
      </div>
    </div>
  );
}
