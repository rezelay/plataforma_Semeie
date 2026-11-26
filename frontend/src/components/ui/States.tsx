import type { ReactNode } from "react";
import { mensagemDeErro } from "@/api/client";
import { cn } from "@/lib/forms";
import { Button } from "./Button";
import { Icon, type IconName } from "./Icon";

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("skeleton rounded-xl", className)} />;
}

/** Esqueleto de lista: anuncia "carregando" uma única vez para leitores de tela. */
export function ListSkeleton({ linhas = 4, className }: { linhas?: number; className?: string }) {
  return (
    <div role="status" aria-live="polite" className={cn("grid gap-3", className)}>
      <span className="sr-only">Carregando…</span>
      {Array.from({ length: linhas }, (_, i) => (
        <div key={i} className="flex items-center gap-4 rounded-[var(--radius-card)] border border-line bg-white p-5">
          <Skeleton className="size-11 rounded-2xl" />
          <div className="grid flex-1 gap-2">
            <Skeleton className="h-4 w-2/5" />
            <Skeleton className="h-3 w-3/5" />
          </div>
          <Skeleton className="hidden h-7 w-24 rounded-full sm:block" />
        </div>
      ))}
    </div>
  );
}

export function CardGridSkeleton({ itens = 3 }: { itens?: number }) {
  return (
    <div role="status" className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      <span className="sr-only">Carregando…</span>
      {Array.from({ length: itens }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-[1.35rem] border border-line bg-white">
          <Skeleton className="h-52 rounded-none" />
          <div className="grid gap-3 p-5">
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="h-6 w-4/5" />
            <Skeleton className="h-2.5 w-full rounded-full" />
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({
  icon = "leaf",
  title,
  description,
  action,
  className,
}: {
  icon?: IconName;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid min-h-[300px] place-items-center content-center gap-3 rounded-[1.4rem] border border-dashed border-primary/25 bg-white px-6 py-10 text-center",
        className,
      )}
    >
      <span className="grid size-14 place-items-center rounded-full bg-highlight">
        <Icon name={icon} size={24} />
      </span>
      <h3 className="mt-1 text-lg font-extrabold">{title}</h3>
      {description && <p className="max-w-md text-sm leading-6 text-secondary">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry, className }: { error: unknown; onRetry?: () => void; className?: string }) {
  return (
    <div
      role="alert"
      className={cn(
        "grid min-h-[260px] place-items-center content-center gap-3 rounded-[1.4rem] border border-error/25 bg-white px-6 py-10 text-center",
        className,
      )}
    >
      <span className="grid size-14 place-items-center rounded-full bg-error/10 text-error">
        <Icon name="alert" size={24} />
      </span>
      <h3 className="mt-1 text-lg font-extrabold">Não foi possível carregar</h3>
      <p className="max-w-md text-sm leading-6 text-secondary">{mensagemDeErro(error)}</p>
      {onRetry && (
        <Button variant="secondary" iconLeft="refresh" onClick={onRetry} className="mt-2">
          Tentar novamente
        </Button>
      )}
    </div>
  );
}
