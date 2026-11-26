import { animate, motion, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { formatarNumero } from "@/lib/format";
import { cn } from "@/lib/forms";

/** Número que conta de 0 até o valor quando entra na tela (ou aparece direto com movimento reduzido). */
export function AnimatedNumber({
  value,
  format = formatarNumero,
  duration = 1.4,
  className,
}: {
  value: number;
  format?: (n: number) => string;
  duration?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const visivel = useInView(ref, { once: true, margin: "-40px" });
  const reduzir = useReducedMotion();
  const [exibido, setExibido] = useState(0);

  useEffect(() => {
    if (!visivel) return;
    if (reduzir) {
      // Sem animação: o valor final aparece no próximo quadro.
      const quadro = requestAnimationFrame(() => setExibido(value));
      return () => cancelAnimationFrame(quadro);
    }
    const controle = animate(0, value, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setExibido(Number.isInteger(value) ? Math.round(v) : Math.round(v * 10) / 10),
    });
    return () => controle.stop();
  }, [visivel, value, duration, reduzir]);

  return (
    <span ref={ref} className={cn("tabular-nums", className)}>
      {format(exibido)}
      <span className="sr-only"> (valor final: {format(value)})</span>
    </span>
  );
}

/** Barra de progresso que se preenche ao aparecer. */
export function ProgressBar({
  value,
  label,
  className,
  tone = "primary",
}: {
  value: number;
  label: string;
  className?: string;
  tone?: "primary" | "highlight";
}) {
  const ref = useRef<HTMLDivElement>(null);
  const visivel = useInView(ref, { once: true });
  const reduzir = useReducedMotion();
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      ref={ref}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      className={cn("h-2.5 overflow-hidden rounded-full bg-track", className)}
    >
      <motion.div
        className={cn("h-full rounded-full", tone === "primary" ? "bg-primary" : "bg-highlight")}
        initial={{ width: reduzir ? `${pct}%` : 0 }}
        animate={{ width: visivel ? `${pct}%` : reduzir ? `${pct}%` : 0 }}
        transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
      />
    </div>
  );
}

/** Entrada suave (fade + subida) ao rolar até o elemento. */
export function Reveal({
  children,
  delay = 0,
  className,
  as = "div",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "li" | "article" | "section";
}) {
  const reduzir = useReducedMotion();
  const Comp = motion[as];
  return (
    <Comp
      className={className}
      initial={reduzir ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </Comp>
  );
}
