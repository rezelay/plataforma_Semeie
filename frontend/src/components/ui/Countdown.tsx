import { useEffect, useState } from "react";
import { cn } from "@/lib/forms";
import { Icon } from "./Icon";

const PRAZO_TOTAL_MS = 24 * 60 * 60 * 1000;

function useAgora(intervalo = 1000) {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setAgora(Date.now()), intervalo);
    return () => window.clearInterval(id);
  }, [intervalo]);
  return agora;
}

/**
 * RN06: contagem regressiva do prazo de 24 h para a organização responder.
 * Fica âmbar nas últimas 6 h e vermelha na última hora. O texto para leitores de tela
 * é atualizado só a cada minuto (aria-live educado) para não ser verboso.
 */
export function Countdown({ ate, compact, className }: { ate: string; compact?: boolean; className?: string }) {
  const agora = useAgora();
  const fim = new Date(ate).getTime();
  const restante = Math.max(0, fim - agora);
  const h = Math.floor(restante / 3_600_000);
  const m = Math.floor((restante % 3_600_000) / 60_000);
  const s = Math.floor((restante % 60_000) / 1000);
  const p = (n: number) => String(n).padStart(2, "0");
  const expirado = restante === 0;
  const tom = expirado || h < 1 ? "danger" : h < 6 ? "warn" : "ok";
  const pct = (restante / PRAZO_TOTAL_MS) * 100;

  const cores = {
    ok: "bg-primary/6 text-primary",
    warn: "bg-warning/12 text-[#6b4600]",
    danger: "bg-error/10 text-error",
  }[tom];

  const leitura = expirado ? "Prazo de resposta encerrado" : `Restam ${h} horas e ${m} minutos para responder`;

  if (compact) {
    return (
      <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-extrabold", cores, className)}>
        <Icon name="clock" size={14} />
        <span aria-hidden="true" className="tabular-nums">
          {expirado ? "Prazo encerrado" : `${p(h)}:${p(m)}:${p(s)}`}
        </span>
        <span className="sr-only">{leitura}</span>
      </span>
    );
  }

  return (
    <div className={cn("rounded-2xl p-4", cores, className)}>
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-xs font-extrabold tracking-[0.08em] uppercase">
          <Icon name="clock" size={16} /> Prazo para resposta
        </p>
        <span aria-live="polite" className="sr-only">
          {leitura}
        </span>
      </div>
      <p aria-hidden="true" className="mt-2 text-3xl font-extrabold tracking-[-0.04em] tabular-nums">
        {expirado ? "Encerrado" : `${p(h)}h ${p(m)}m ${p(s)}s`}
      </p>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-current/15">
        <div className="h-full rounded-full bg-current transition-[width] duration-1000 ease-linear" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-2 text-xs font-semibold opacity-80">
        {expirado
          ? "Sem resposta no prazo, a doação volta a ficar disponível (RN06)."
          : "Se a organização não responder, a doação volta a ficar disponível."}
      </p>
    </div>
  );
}
