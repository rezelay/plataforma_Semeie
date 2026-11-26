import { motion } from "framer-motion";
import { Link, useSearchParams } from "react-router";
import { ApiError } from "@/api/client";
import { doacoesApi } from "@/api/endpoints";
import { chaves, useLista, useMinhaOrganizacao } from "@/api/queries";
import type { Doacao, StatusDoacao } from "@/api/types";
import { PageHeader } from "@/components/layout/Brand";
import { Badge } from "@/components/ui/Card";
import { Countdown } from "@/components/ui/Countdown";
import { FormAlert } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { listaCascata } from "@/components/ui/motionVariants";
import { FilterChips, Pagination } from "@/components/ui/Navigation";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/States";
import { aguardandoResposta } from "@/lib/doacao";
import { codigoCurto, formatarData, formatarDataHora, formatarQuantidade } from "@/lib/format";
import { categorias, listaStatusDoacao, statusDoacao } from "@/lib/labels";
import { useTitle } from "@/lib/useTitle";
import { OrgDonationActions } from "../shared/DonationActions";

function CartaoRecebida({ doacao }: { doacao: Doacao }) {
  const status = statusDoacao[doacao.status];
  return (
    <motion.li
      variants={listaCascata.item}
      layout
      className="grid content-start gap-4 rounded-[var(--radius-card)] border border-line bg-white p-5 shadow-[var(--shadow-card)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge tom={status.tom}>{status.rotulo}</Badge>
        {aguardandoResposta(doacao) ? (
          <Countdown ate={doacao.prazoRespostaAte!} compact />
        ) : (
          <span className="text-xs font-semibold text-secondary">{codigoCurto(doacao.id)}</span>
        )}
      </div>
      <div>
        <h3 className="text-lg leading-6 font-extrabold">{doacao.descricao}</h3>
        <p className="mt-1 text-sm font-bold">
          {formatarQuantidade(doacao.quantidade, doacao.unidade)} · {categorias[doacao.categoria]}
          {doacao.perecivel && <span className="ml-2 text-xs font-extrabold text-accent-strong">perecível</span>}
        </p>
      </div>
      <ul className="grid gap-1.5 text-xs font-semibold text-secondary">
        <li className="flex items-start gap-2">
          <Icon name="map" size={15} className="mt-px shrink-0" /> {doacao.enderecoColeta}
        </li>
        <li className="flex items-center gap-2">
          <Icon name="calendar" size={15} /> Validade: {formatarData(doacao.dataValidade)}
        </li>
        {doacao.coletaAgendadaPara && (
          <li className="flex items-center gap-2 text-primary">
            <Icon name="truck" size={15} /> Coleta: {formatarDataHora(doacao.coletaAgendadaPara)}
          </li>
        )}
        {doacao.campanhaId && (
          <li className="flex items-center gap-2 text-primary">
            <Icon name="flag" size={15} /> Vinculada a uma campanha
          </li>
        )}
      </ul>
      <div className="border-t border-line pt-4">
        <OrgDonationActions doacao={doacao} compacto />
      </div>
      <Link
        to={`/organizacao/doacoes/${doacao.id}`}
        className="inline-flex items-center gap-1 text-xs font-extrabold underline-offset-4 hover:underline"
      >
        Ver detalhes e linha do tempo <Icon name="chevron" size={14} />
      </Link>
    </motion.li>
  );
}

/** RF15–RF17 e RF19: doações direcionadas à organização, com ações por etapa. */
export function ReceivedDonationsPage() {
  useTitle("Doações recebidas");
  const org = useMinhaOrganizacao();
  const [params, setParams] = useSearchParams();
  const status = (params.get("status") ?? "") as StatusDoacao | "";
  const pagina = Number(params.get("pagina") ?? "1") || 1;
  const semOrganizacao = org.error instanceof ApiError && org.error.status === 404;

  const lista = useLista(
    [...chaves.doacoes, "recebidas", { status, pagina }],
    () => doacoesApi.recebidas({ status: status || undefined, pagina, tamanhoPagina: 10 }),
    !!org.data,
  );

  const mudar = (novoStatus: string, novaPagina = 1) => {
    const p = new URLSearchParams();
    if (novoStatus) p.set("status", novoStatus);
    if (novaPagina > 1) p.set("pagina", String(novaPagina));
    setParams(p, { replace: true });
  };

  return (
    <>
      <PageHeader
        eyebrow="Operação"
        title={
          <>
            Doações <em>recebidas.</em>
          </>
        }
        description="Responda em até 24 horas e atualize cada etapa para manter o doador informado."
      />
      {org.data && org.data.status !== "Verificada" && (
        <div className="mb-5">
          <FormAlert tom="info">
            Sua organização está "{org.data.status === "Pendente" ? "em análise" : org.data.status.toLowerCase()}". Só
            organizações verificadas aceitam e movimentam doações (RN01).
          </FormAlert>
        </div>
      )}
      <FilterChips
        label="Filtrar por status"
        className="mb-5"
        value={status}
        onChange={(v) => mudar(v)}
        options={[
          { value: "" as const, label: "Todas" },
          ...listaStatusDoacao.map((s) => ({ value: s, label: statusDoacao[s].rotulo })),
        ]}
      />
      {semOrganizacao ? (
        <EmptyState
          icon="building"
          title="Cadastre sua organização primeiro"
          description="Depois da verificação, as doações direcionadas a vocês aparecem aqui."
          action={
            <Link to="/organizacao/cadastro" className="text-sm font-extrabold underline">
              Cadastrar organização
            </Link>
          }
        />
      ) : org.isPending || lista.isPending ? (
        <ListSkeleton />
      ) : lista.isError ? (
        <ErrorState error={lista.error} onRetry={() => lista.refetch()} />
      ) : lista.data.itens.length === 0 ? (
        <EmptyState
          icon="box"
          title="Nenhuma doação por aqui"
          description={
            status
              ? "Nenhuma doação com este status."
              : "Quando um doador escolher sua organização, a doação aparece aqui e você recebe uma notificação."
          }
        />
      ) : (
        <>
          <motion.ul
            variants={listaCascata.container}
            initial="hidden"
            animate="show"
            className="grid gap-4 lg:grid-cols-2"
          >
            {lista.data.itens.map((d) => (
              <CartaoRecebida key={d.id} doacao={d} />
            ))}
          </motion.ul>
          <Pagination
            pagina={lista.data.pagina}
            totalPaginas={lista.data.totalPaginas}
            totalItens={lista.data.totalItens}
            carregando={lista.isFetching}
            onChange={(p) => mudar(status, p)}
          />
        </>
      )}
    </>
  );
}
