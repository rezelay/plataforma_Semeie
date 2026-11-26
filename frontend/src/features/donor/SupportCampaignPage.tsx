import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { mensagemDeErro } from "@/api/client";
import { doacoesApi } from "@/api/endpoints";
import { chaves, useCampanha } from "@/api/queries";
import type { Doacao, DoacaoRequest } from "@/api/types";
import { PageHeader } from "@/components/layout/Brand";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { FormAlert } from "@/components/ui/Field";
import { ProgressBar } from "@/components/ui/Motion";
import { FilterChips } from "@/components/ui/Navigation";
import { EmptyState, ErrorState, ListSkeleton, Skeleton } from "@/components/ui/States";
import { aguardandoResposta } from "@/lib/doacao";
import { codigoCurto, formatarData, formatarQuantidade, lerData } from "@/lib/format";
import { cn } from "@/lib/forms";
import { categorias, unidades } from "@/lib/labels";
import { useAgora } from "@/lib/useAgora";
import { useTitle } from "@/lib/useTitle";
import { DonationForm } from "./DonationForm";

type Modo = "existente" | "nova";

/** RF24: o doador vincula uma doação a uma campanha ativa (mesma categoria e unidade — RN10/RN11). */
export function SupportCampaignPage() {
  const { id } = useParams();
  const campanha = useCampanha(id);
  useTitle("Apoiar campanha");
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [modo, setModo] = useState<Modo>("existente");
  const [selecionada, setSelecionada] = useState<string | null>(null);
  const [vinculando, setVinculando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const agora = useAgora();

  const cadastradas = useQuery({
    queryKey: [...chaves.doacoes, "minhas", { status: "Cadastrada", tamanhoPagina: 50 }],
    queryFn: () => doacoesApi.minhas({ status: "Cadastrada", tamanhoPagina: 50 }),
  });

  const c = campanha.data;
  const elegiveis: Doacao[] =
    c && cadastradas.data
      ? cadastradas.data.itens.filter(
          (d) => d.categoria === c.categoria && d.unidade === c.unidade && !aguardandoResposta(d) && !d.campanhaId,
        )
      : [];

  const concluir = async (doacaoId: string) => {
    await doacoesApi.vincularCampanha(doacaoId, id!);
    await Promise.all([chaves.doacoes, chaves.notificacoes, chaves.campanhas].map((k) => qc.invalidateQueries({ queryKey: k })));
    toast.success("Doação vinculada! A organização da campanha tem até 24 horas para aceitar.");
    navigate(`/doador/doacoes/${doacaoId}`);
  };

  const vincularExistente = async () => {
    if (!selecionada) return setErro("Escolha uma das suas doações.");
    setErro(null);
    setVinculando(true);
    try {
      await concluir(selecionada);
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setVinculando(false);
    }
  };

  const criarEVincular = async (dados: DoacaoRequest) => {
    const nova = await doacoesApi.cadastrar(dados);
    try {
      await concluir(nova.id);
    } catch (e) {
      // A doação foi criada, mas o vínculo falhou (ex.: campanha encerrou agora): seguimos para o detalhe.
      await qc.invalidateQueries({ queryKey: chaves.doacoes });
      toast.error(`Doação cadastrada, mas não foi possível vincular: ${mensagemDeErro(e)}`);
      navigate(`/doador/doacoes/${nova.id}`);
    }
  };

  if (campanha.isPending) return <Skeleton className="h-96 rounded-[var(--radius-card)]" />;
  if (campanha.isError) return <ErrorState error={campanha.error} onRetry={() => campanha.refetch()} />;

  const aberta = c!.status === "Ativa" && c!.percentualAtingido < 100 && lerData(c!.dataTermino).getTime() + 86_400_000 > agora;

  return (
    <>
      <PageHeader
        eyebrow="Apoiar campanha"
        back={{ to: `/campanhas/${id}`, label: "Voltar à campanha" }}
        title={
          <>
            Sua doação para <em>{c!.titulo}.</em>
          </>
        }
        description={`A campanha aceita ${categorias[c!.categoria].toLowerCase()} medido em ${unidades[c!.unidade].longa}. A doação vai direto para ${c!.organizacaoNome ?? "a organização responsável"}.`}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(280px,1fr)]">
        <Card className="sm:p-8">
          {!aberta ? (
            <EmptyState
              icon="lock"
              title="Esta campanha não recebe novas doações"
              description="Ela atingiu a meta, venceu ou foi encerrada (RN11)."
              action={<ButtonLink to="/campanhas">Ver outras campanhas</ButtonLink>}
            />
          ) : (
            <>
              <FilterChips<Modo>
                label="Como você quer apoiar"
                value={modo}
                onChange={(m) => {
                  setModo(m);
                  setErro(null);
                }}
                options={[
                  { value: "existente", label: "Usar uma doação cadastrada" },
                  { value: "nova", label: "Cadastrar nova doação" },
                ]}
              />
              <div className="mt-6">
                {modo === "nova" ? (
                  <DonationForm
                    travado={{ categoria: c!.categoria, unidade: c!.unidade }}
                    submitLabel="Cadastrar e apoiar"
                    onSubmit={criarEVincular}
                  />
                ) : cadastradas.isPending ? (
                  <ListSkeleton linhas={2} />
                ) : elegiveis.length === 0 ? (
                  <EmptyState
                    icon="box"
                    title="Nenhuma doação compatível"
                    description={`Você não tem doações de ${categorias[c!.categoria].toLowerCase()} em ${unidades[c!.unidade].longa} sem destino. Cadastre uma nova.`}
                    action={<Button onClick={() => setModo("nova")}>Cadastrar nova doação</Button>}
                  />
                ) : (
                  <fieldset className="grid gap-3">
                    <legend className="mb-2 text-sm font-extrabold">Escolha a doação</legend>
                    {elegiveis.map((d) => (
                      <label
                        key={d.id}
                        className={cn(
                          "flex cursor-pointer items-center gap-4 rounded-2xl border p-4 transition",
                          selecionada === d.id ? "border-primary bg-highlight/25" : "border-primary/15 hover:border-primary",
                        )}
                      >
                        <input
                          type="radio"
                          name="doacao"
                          value={d.id}
                          checked={selecionada === d.id}
                          onChange={() => setSelecionada(d.id)}
                          className="size-5 accent-primary"
                        />
                        <span className="grid gap-0.5">
                          <strong className="text-sm">{d.descricao}</strong>
                          <span className="text-xs text-secondary">
                            {codigoCurto(d.id)} · {formatarQuantidade(d.quantidade, d.unidade)} · validade{" "}
                            {formatarData(d.dataValidade)}
                          </span>
                        </span>
                      </label>
                    ))}
                    {erro && <FormAlert>{erro}</FormAlert>}
                    <Button onClick={vincularExistente} loading={vinculando} size="lg" icon="heart" className="mt-2 w-fit">
                      Vincular à campanha
                    </Button>
                  </fieldset>
                )}
              </div>
            </>
          )}
        </Card>

        <Card as="aside" className="h-fit">
          <CardHeader eyebrow={c!.organizacaoNome ?? "Campanha"} title={c!.titulo} />
          <ProgressBar value={c!.percentualAtingido} label="Progresso da campanha" className="mt-5" />
          <p className="mt-2 text-sm font-bold">
            {formatarQuantidade(c!.quantidadeArrecadada, c!.unidade)} de {formatarQuantidade(c!.meta, c!.unidade)} ·{" "}
            {Math.round(c!.percentualAtingido)}%
          </p>
          <p className="mt-4 text-xs leading-5 text-secondary">
            O progresso só aumenta quando a organização confirma a entrega da sua doação (RN10).
          </p>
        </Card>
      </div>
    </>
  );
}
