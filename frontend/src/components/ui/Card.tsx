import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/forms";
import type { Tom } from "@/lib/labels";

export function Card({
  className,
  interactive,
  as: Tag = "section",
  ...props
}: HTMLAttributes<HTMLElement> & { interactive?: boolean; as?: "section" | "article" | "div" | "aside" | "li" }) {
  return (
    <Tag
      className={cn(
        "rounded-[var(--radius-card)] border border-line bg-white p-5 shadow-[var(--shadow-card)] sm:p-6",
        interactive && "transition duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow-lift)]",
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({
  eyebrow,
  title,
  action,
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-start justify-between gap-4", className)}>
      <div className="min-w-0">
        {eyebrow && <p className="text-xs font-bold text-secondary">{eyebrow}</p>}
        <h2 className="mt-0.5 text-lg font-extrabold tracking-[-0.02em]">{title}</h2>
      </div>
      {action}
    </div>
  );
}

const tons: Record<Tom, string> = {
  success: "bg-success/12 text-[#1f5c23]",
  error: "bg-error/10 text-error",
  warning: "bg-warning/12 text-[#6b4600]",
  info: "bg-info/10 text-info",
  neutral: "bg-primary/8 text-primary",
  highlight: "bg-highlight/60 text-primary",
};

const pontos: Record<Tom, string> = {
  success: "bg-success",
  error: "bg-error",
  warning: "bg-warning",
  info: "bg-info",
  neutral: "bg-primary/60",
  highlight: "bg-primary",
};

export function Badge({ tom = "neutral", children, className }: { tom?: Tom; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-extrabold whitespace-nowrap",
        tons[tom],
        className,
      )}
    >
      <span aria-hidden="true" className={cn("size-1.5 rounded-full", pontos[tom])} />
      {children}
    </span>
  );
}

export function Avatar({ texto, className }: { texto: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-full bg-highlight text-xs font-extrabold text-primary",
        className,
      )}
    >
      {texto}
    </span>
  );
}

/** Lista de pares rótulo/valor (dl). */
export function DescriptionList({
  itens,
  className,
}: {
  itens: { rotulo: ReactNode; valor: ReactNode; largo?: boolean }[];
  className?: string;
}) {
  return (
    <dl className={cn("grid gap-x-6 gap-y-4 sm:grid-cols-2", className)}>
      {itens.map(({ rotulo, valor, largo }, i) => (
        <div key={i} className={cn("grid gap-0.5", largo && "sm:col-span-2")}>
          <dt className="text-xs font-bold text-secondary">{rotulo}</dt>
          <dd className="text-sm font-extrabold break-words">{valor}</dd>
        </div>
      ))}
    </dl>
  );
}
