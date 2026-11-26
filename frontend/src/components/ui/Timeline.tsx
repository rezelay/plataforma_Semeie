import { motion, useReducedMotion } from "framer-motion";
import type { Doacao } from "@/api/types";
import { formatarDataHora } from "@/lib/format";
import { cn } from "@/lib/forms";
import { Icon, type IconName } from "./Icon";

interface Etapa {
  chave: string;
  titulo: string;
  detalhe: string;
  icone: IconName;
  estado: "feito" | "atual" | "pendente" | "cancelado";
}

/** Quantas linhas da linha do tempo já foram concluídas em cada status (RN07). */
function etapasConcluidas(d: Doacao): number {
  switch (d.status) {
    case "Cadastrada":
      return d.organizacaoId ? 2 : 1;
    case "Aceita":
      return 3;
    case "ColetaAgendada":
      return 4;
    case "Coletada":
      return 5;
    case "Entregue":
      return 6;
    case "Cancelada":
      // A API não guarda o status anterior ao cancelamento: usamos os campos preenchidos como pista.
      return d.coletaAgendadaPara ? 4 : d.organizacaoId ? 2 : 1;
  }
}

/**
 * RN07: Cadastrada → Aceita → Coleta agendada → Coletada → Entregue.
 * "Enviada à organização" é uma subetapa de Cadastrada (o status só muda no aceite).
 * A API guarda os horários de cadastro, envio, agendamento e entrega; as outras etapas ficam sem data.
 */
function montarEtapas(d: Doacao): Etapa[] {
  const concluidas = etapasConcluidas(d);
  const linhas: Omit<Etapa, "estado">[] = [
    { chave: "cadastrada", titulo: "Doação cadastrada", detalhe: formatarDataHora(d.criadoEm), icone: "box" },
    {
      chave: "enviada",
      titulo: d.campanhaId ? "Vinculada a uma campanha" : "Enviada à organização",
      detalhe: d.direcionadaEm
        ? formatarDataHora(d.direcionadaEm)
        : d.motivoRecusa
          ? "A organização anterior não aceitou. Escolha outro destino."
          : "Aguardando você escolher o destino",
      icone: "map",
    },
    {
      chave: "aceita",
      titulo: "Aceita pela organização",
      detalhe: concluidas >= 3 ? "A organização confirmou que vai receber" : "A organização tem até 24 h para responder",
      icone: "check",
    },
    {
      chave: "agendada",
      titulo: "Coleta agendada",
      detalhe: d.coletaAgendadaPara ? formatarDataHora(d.coletaAgendadaPara) : "Data e horário a combinar",
      icone: "calendar",
    },
    {
      chave: "coletada",
      titulo: "Coletada",
      detalhe: concluidas >= 5 ? "Os alimentos saíram do endereço de coleta" : "A organização registra a retirada",
      icone: "truck",
    },
    {
      chave: "entregue",
      titulo: "Entregue",
      detalhe: d.entregueEm ? formatarDataHora(d.entregueEm) : "A organização confirma a entrega",
      icone: "heart",
    },
  ];

  if (d.status === "Cancelada") {
    return [
      ...linhas.slice(0, concluidas).map((l) => ({ ...l, estado: "feito" as const })),
      {
        chave: "cancelada",
        titulo: "Doação cancelada",
        detalhe: d.motivoCancelamento ?? formatarDataHora(d.atualizadoEm),
        icone: "x_circle",
        estado: "cancelado",
      },
    ];
  }

  return linhas.map((l, i) => ({
    ...l,
    estado: i < concluidas ? "feito" : i === concluidas ? "atual" : "pendente",
  }));
}

export function DonationTimeline({ doacao }: { doacao: Doacao }) {
  const etapas = montarEtapas(doacao);
  const reduzir = useReducedMotion();
  return (
    <ol className="grid" aria-label="Linha do tempo da doação">
      {etapas.map((etapa, i) => {
        const ultima = i === etapas.length - 1;
        const feito = etapa.estado === "feito";
        return (
          <motion.li
            key={etapa.chave}
            className="relative grid grid-cols-[2.5rem_1fr] gap-4 pb-6 last:pb-0"
            initial={reduzir ? false : { opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.08, duration: 0.35 }}
            aria-current={etapa.estado === "atual" ? "step" : undefined}
          >
            {!ultima && (
              <span
                aria-hidden="true"
                className={cn(
                  "absolute top-10 bottom-0 left-[1.2rem] w-0.5 rounded",
                  feito ? "bg-primary" : "bg-track",
                )}
              />
            )}
            <span
              className={cn(
                "relative z-10 grid size-10 place-items-center rounded-full border-2",
                feito && "border-primary bg-primary text-white",
                etapa.estado === "atual" && "border-primary bg-highlight text-primary",
                etapa.estado === "pendente" && "border-track bg-white text-secondary/60",
                etapa.estado === "cancelado" && "border-error bg-error text-white",
              )}
            >
              {etapa.estado === "atual" && !reduzir && (
                <span aria-hidden="true" className="absolute inset-0 animate-ping rounded-full bg-highlight/70" />
              )}
              <Icon name={feito ? "check" : etapa.icone} size={18} className="relative" />
            </span>
            <div className="pt-1.5">
              <p className={cn("text-sm font-extrabold", etapa.estado === "pendente" && "text-secondary")}>
                {etapa.titulo}
                <span className="sr-only">
                  {" "}
                  ({{ feito: "concluída", atual: "etapa atual", pendente: "pendente", cancelado: "cancelada" }[etapa.estado]})
                </span>
              </p>
              <p className={cn("mt-0.5 text-xs font-semibold", etapa.estado === "cancelado" ? "text-error" : "text-secondary")}>
                {etapa.detalhe}
              </p>
            </div>
          </motion.li>
        );
      })}
    </ol>
  );
}
