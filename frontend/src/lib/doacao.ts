import type { Doacao } from "@/api/types";

/** RN06: a organização ainda está dentro do prazo de 24 h para responder? */
export function aguardandoResposta(d: Doacao) {
  return d.status === "Cadastrada" && !!d.prazoRespostaAte && new Date(d.prazoRespostaAte).getTime() > Date.now();
}

/** Direcionada, mas o prazo terminou e a tarefa periódica ainda não liberou a doação. */
export function prazoExpirado(d: Doacao) {
  return d.status === "Cadastrada" && !!d.prazoRespostaAte && new Date(d.prazoRespostaAte).getTime() <= Date.now();
}

/** RN08: o doador edita ou cancela somente antes da coleta. */
export const antesDaColeta = (d: Doacao) => ["Cadastrada", "Aceita", "ColetaAgendada"].includes(d.status);
