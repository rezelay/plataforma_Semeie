import { motion } from "framer-motion";
import { Link } from "react-router";
import type { Doacao } from "@/api/types";
import { Badge } from "@/components/ui/Card";
import { Countdown } from "@/components/ui/Countdown";
import { Icon } from "@/components/ui/Icon";
import { listaCascata } from "@/components/ui/motionVariants";
import { codigoCurto, formatarData, formatarQuantidade, tempoRelativo } from "@/lib/format";
import { aguardandoResposta } from "@/lib/doacao";
import { categorias, statusDoacao } from "@/lib/labels";

/** Linha clicável de doação (lista do doador, painel e administração). */
export function DonationRow({ doacao, to }: { doacao: Doacao; to: string }) {
  const status = statusDoacao[doacao.status];
  const semDestino = doacao.status === "Cadastrada" && !doacao.organizacaoId;
  return (
    <motion.li variants={listaCascata.item}>
      <Link
        to={to}
        className="group grid gap-3 border-b border-line p-4 transition last:border-b-0 hover:bg-highlight/12 sm:grid-cols-[auto_1fr_auto_auto] sm:items-center sm:gap-5 sm:px-5"
      >
        <span className="hidden size-11 place-items-center rounded-2xl bg-highlight/45 sm:grid">
          <Icon name="box" size={20} />
        </span>
        <span className="grid min-w-0 gap-0.5">
          <span className="text-xs font-semibold text-secondary">
            {codigoCurto(doacao.id)} · {categorias[doacao.categoria]}
          </span>
          <strong className="truncate text-[0.95rem]">{doacao.descricao}</strong>
          <span className="text-xs font-semibold text-secondary">
            {formatarQuantidade(doacao.quantidade, doacao.unidade)} · validade {formatarData(doacao.dataValidade)}
          </span>
        </span>
        <span className="flex flex-wrap items-center gap-2 sm:grid sm:justify-items-end">
          <Badge tom={status.tom}>{status.rotulo}</Badge>
          {aguardandoResposta(doacao) ? (
            <Countdown ate={doacao.prazoRespostaAte!} compact />
          ) : semDestino ? (
            <span className="text-xs font-extrabold text-accent-strong">Escolha um destino</span>
          ) : (
            <span className="text-xs font-semibold text-secondary">atualizada {tempoRelativo(doacao.atualizadoEm)}</span>
          )}
        </span>
        <span className="hidden items-center gap-1 text-xs font-extrabold sm:flex">
          Detalhes <Icon name="chevron" size={16} className="transition group-hover:translate-x-0.5" />
        </span>
      </Link>
    </motion.li>
  );
}

export function DonationList({ doacoes, rota }: { doacoes: Doacao[]; rota: (d: Doacao) => string }) {
  return (
    <motion.ul
      variants={listaCascata.container}
      initial="hidden"
      animate="show"
      className="overflow-hidden rounded-[1.2rem] border border-line bg-white shadow-[var(--shadow-card)]"
    >
      {doacoes.map((d) => (
        <DonationRow key={d.id} doacao={d} to={rota(d)} />
      ))}
    </motion.ul>
  );
}
