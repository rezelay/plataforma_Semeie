import { useState, type FormEvent } from "react";
import { ApiError, mensagemDeErro } from "@/api/client";
import { doacoesApi } from "@/api/endpoints";
import { chaves, useAcao } from "@/api/queries";
import type { Doacao } from "@/api/types";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { ConfirmDialog } from "@/components/ui/Modal";
import { aguardandoResposta } from "@/lib/doacao";
import { useAgora } from "@/lib/useAgora";
import { comFusoLocal, formatarDataHora, paraDatetimeLocal } from "@/lib/format";

const invalidar = [chaves.doacoes, chaves.notificacoes, chaves.campanhas, chaves.impacto];

/** RF16: agendar ou reagendar a coleta (doador ou organização). Futuro e até o fim do dia de validade. */
export function ScheduleForm({ doacao, onDone }: { doacao: Doacao; onDone?: () => void }) {
  const reagendar = doacao.status === "ColetaAgendada";
  const [valor, setValor] = useState(doacao.coletaAgendadaPara ? paraDatetimeLocal(new Date(doacao.coletaAgendadaPara)) : "");
  const [erro, setErro] = useState<string | null>(null);
  const acao = useAcao((dataHora: string) => doacoesApi.agendar(doacao.id, dataHora), {
    sucesso: (d) => `Coleta agendada para ${formatarDataHora(d.coletaAgendadaPara)}.`,
    invalidar,
    toastErro: false,
    onSuccess: () => onDone?.(),
  });

  const agora = useAgora();
  const minimo = paraDatetimeLocal(new Date(agora + 5 * 60_000));
  const maximo = `${doacao.dataValidade}T23:59`;

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    setErro(null);
    if (!valor) return setErro("Escolha a data e o horário da coleta.");
    if (new Date(valor).getTime() <= Date.now()) return setErro("A coleta deve ser agendada para uma data futura.");
    if (valor > maximo) return setErro("A coleta deve ocorrer até a data de validade do alimento.");
    acao.mutate(comFusoLocal(valor), {
      onError: (e) => {
        const campo = e instanceof ApiError ? e.erros.find((x) => x.campo === "dataHoraColeta") : undefined;
        setErro(campo?.mensagem ?? mensagemDeErro(e));
      },
    });
  };

  return (
    <form onSubmit={enviar} noValidate className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-start">
      <Input
        label={reagendar ? "Nova data e horário" : "Data e horário da coleta"}
        type="datetime-local"
        min={minimo}
        max={maximo}
        value={valor}
        onChange={(e) => setValor(e.target.value)}
        help="Até o fim do dia de validade do alimento."
        error={erro ?? undefined}
      />
      <Button
        type="submit"
        variant="dark"
        loading={acao.isPending}
        iconLeft="calendar"
        className="sm:mt-[1.65rem]"
        data-testid="botao-agendar-coleta"
      >
        {reagendar ? "Reagendar" : "Agendar coleta"}
      </Button>
    </form>
  );
}

type Dialogo = "recusar" | "cancelar" | null;

/** Ações da organização de destino, conforme o status (RF15, RF16, RF17, RN08, RN09). */
export function OrgDonationActions({ doacao, compacto }: { doacao: Doacao; compacto?: boolean }) {
  const [dialogo, setDialogo] = useState<Dialogo>(null);
  const [erroDialogo, setErroDialogo] = useState<string | null>(null);
  const fechar = () => {
    setDialogo(null);
    setErroDialogo(null);
  };

  const aceitar = useAcao(() => doacoesApi.aceitar(doacao.id), {
    sucesso: "Doação aceita! Agora combine a coleta.",
    invalidar,
  });
  const coleta = useAcao(() => doacoesApi.registrarColeta(doacao.id), { sucesso: "Coleta registrada.", invalidar });
  const entrega = useAcao(() => doacoesApi.confirmarEntrega(doacao.id), {
    sucesso: "Entrega confirmada. Obrigado por alimentar sua comunidade!",
    invalidar,
  });
  const recusar = useAcao((motivo: string) => doacoesApi.recusar(doacao.id, motivo), {
    sucesso: "Doação recusada. O doador foi avisado.",
    invalidar,
    toastErro: false,
    onSuccess: fechar,
  });
  const cancelar = useAcao((motivo: string) => doacoesApi.cancelar(doacao.id, motivo), {
    sucesso: "Doação cancelada. O doador foi avisado.",
    invalidar,
    toastErro: false,
    onSuccess: fechar,
  });

  const prazoAberto = aguardandoResposta(doacao);
  const podeCancelar = ["Aceita", "ColetaAgendada", "Coletada"].includes(doacao.status);

  return (
    <div className="grid gap-4">
      {doacao.status === "Cadastrada" &&
        (prazoAberto ? (
          <div className="flex flex-wrap gap-3">
            <Button
              onClick={() => aceitar.mutate(undefined)}
              loading={aceitar.isPending}
              iconLeft="check"
              data-testid="botao-aceitar-doacao"
            >
              Aceitar doação
            </Button>
            <Button variant="danger" onClick={() => setDialogo("recusar")}>
              Recusar
            </Button>
          </div>
        ) : (
          <p className="text-sm font-bold text-error">O prazo de 24 h para responder terminou (RN06).</p>
        ))}

      {(doacao.status === "Aceita" || (doacao.status === "ColetaAgendada" && !compacto)) && <ScheduleForm doacao={doacao} />}

      {doacao.status === "ColetaAgendada" && (
        <Button
          variant={compacto ? "primary" : "dark"}
          onClick={() => coleta.mutate(undefined)}
          loading={coleta.isPending}
          iconLeft="truck"
          className="w-fit"
          data-testid="botao-registrar-coleta"
        >
          Registrar coleta
        </Button>
      )}
      {doacao.status === "Coletada" && (
        <Button onClick={() => entrega.mutate(undefined)} loading={entrega.isPending} iconLeft="heart"
          className="w-fit"
          data-testid="botao-confirmar-entrega"
        >
          Confirmar entrega
        </Button>
      )}
      {podeCancelar && !compacto && (
        <Button variant="danger" size="sm" onClick={() => setDialogo("cancelar")} className="w-fit">
          Cancelar doação
        </Button>
      )}

      <ConfirmDialog
        open={dialogo === "recusar"}
        onClose={fechar}
        title="Recusar esta doação?"
        description="A doação volta a ficar disponível para o doador escolher outra organização."
        confirmLabel="Recusar doação"
        variant="danger"
        loading={recusar.isPending}
        motivo={{ label: "Motivo da recusa", obrigatorio: true, placeholder: "Ex.: não temos refrigeração para este volume." }}
        error={erroDialogo}
        onConfirm={(m) => recusar.mutate(m, { onError: (e) => setErroDialogo(mensagemDeErro(e)) })}
      />
      <ConfirmDialog
        open={dialogo === "cancelar"}
        onClose={fechar}
        title="Cancelar esta doação?"
        description="O cancelamento é definitivo. Informe o motivo para o doador (RN08)."
        confirmLabel="Cancelar doação"
        variant="danger"
        loading={cancelar.isPending}
        motivo={{ label: "Motivo do cancelamento", obrigatorio: true }}
        error={erroDialogo}
        onConfirm={(m) => cancelar.mutate(m, { onError: (e) => setErroDialogo(mensagemDeErro(e)) })}
      />
    </div>
  );
}
