import { motion } from "framer-motion";
import type { Organizacao } from "@/api/types";
import { ButtonLink } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Card";
import { Icon, type IconName } from "@/components/ui/Icon";
import { formatarData } from "@/lib/format";
import { cn } from "@/lib/forms";
import { statusOrganizacao } from "@/lib/labels";

const visual: Record<Organizacao["status"] | "Sem", { icone: IconName; borda: string; titulo: string; texto: string }> = {
  Sem: {
    icone: "building",
    borda: "border-l-highlight",
    titulo: "Cadastre sua organização",
    texto: "Envie os dados institucionais para a administração verificar. Só organizações verificadas recebem doações e criam campanhas (RN01).",
  },
  Pendente: {
    icone: "clock",
    borda: "border-l-warning",
    titulo: "Cadastro em análise",
    texto: "A administração está conferindo os dados. Enquanto isso, sua organização ainda não recebe doações nem cria campanhas.",
  },
  Reprovada: {
    icone: "alert",
    borda: "border-l-error",
    titulo: "Cadastro reprovado",
    texto: "Corrija os dados indicados e reenvie. O cadastro volta automaticamente para análise.",
  },
  Verificada: {
    icone: "shield",
    borda: "border-l-success",
    titulo: "Organização verificada",
    texto: "Tudo certo! Você pode receber doações e criar campanhas.",
  },
  Desativada: {
    icone: "lock",
    borda: "border-l-secondary",
    titulo: "Organização desativada",
    texto: "A administração desativou esta organização. Ela não recebe doações nem pode ser alterada.",
  },
};

/** Situação da verificação (RF07–RF09), com ação de corrigir e reenviar quando reprovada. */
export function OrgStatusCard({ organizacao }: { organizacao: Organizacao | null }) {
  const chave = organizacao?.status ?? "Sem";
  const v = visual[chave];
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      aria-labelledby="titulo-situacao"
      className={cn(
        "grid gap-4 rounded-[var(--radius-card)] border border-l-[6px] border-line bg-white p-5 shadow-[var(--shadow-card)] sm:grid-cols-[auto_1fr_auto] sm:items-center sm:p-6",
        v.borda,
      )}
    >
      <span className="grid size-12 place-items-center rounded-2xl bg-background">
        <Icon name={v.icone} size={22} />
      </span>
      <div>
        <p className="text-xs font-bold text-secondary">Situação do cadastro</p>
        <h2 id="titulo-situacao" className="mt-0.5 flex flex-wrap items-center gap-2 text-lg font-extrabold">
          {v.titulo}
          {organizacao && <Badge tom={statusOrganizacao[organizacao.status].tom}>{statusOrganizacao[organizacao.status].rotulo}</Badge>}
        </h2>
        <p className="mt-1 text-sm leading-6 text-secondary">{v.texto}</p>
        {organizacao?.status === "Reprovada" && organizacao.motivoReprovacao && (
          <p className="mt-3 rounded-xl bg-error/7 px-4 py-3 text-sm font-bold text-error">
            Motivo: {organizacao.motivoReprovacao}
          </p>
        )}
        {organizacao?.analisadaEm && (
          <p className="mt-2 text-xs text-secondary">Analisada em {formatarData(organizacao.analisadaEm)}</p>
        )}
      </div>
      {chave === "Sem" && (
        <ButtonLink to="/organizacao/cadastro" icon="arrow">
          Cadastrar
        </ButtonLink>
      )}
      {chave === "Reprovada" && (
        <ButtonLink to="/organizacao/cadastro" iconLeft="edit">
          Corrigir e reenviar
        </ButtonLink>
      )}
      {chave === "Pendente" && (
        <ButtonLink to="/organizacao/cadastro" variant="secondary" iconLeft="edit">
          Revisar dados
        </ButtonLink>
      )}
    </motion.section>
  );
}
