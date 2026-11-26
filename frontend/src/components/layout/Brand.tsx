import type { ReactNode } from "react";
import { Link } from "react-router";
import { cn } from "@/lib/forms";
import { Icon } from "../ui/Icon";

/** Logo do protótipo: folha sobre círculo lima + nome. */
export function Brand({ inverse, className, to = "/" }: { inverse?: boolean; className?: string; to?: string }) {
  return (
    <Link
      to={to}
      aria-label="Semeie — página inicial"
      className={cn("inline-flex items-center gap-2.5", inverse ? "text-white" : "text-primary", className)}
    >
      <span className="grid size-10 place-items-center rounded-full bg-highlight text-primary">
        <Icon name="leaf" size={21} />
      </span>
      <span className="text-xl font-extrabold tracking-[-0.04em]">Semeie</span>
    </Link>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
  back,
}: {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  back?: { to: string; label: string };
}) {
  return (
    <header className="mb-8 flex flex-col gap-5 lg:mb-10 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        {back && (
          <Link
            to={back.to}
            className="mb-4 flex w-fit items-center gap-1.5 rounded-md text-sm font-bold text-secondary hover:text-primary"
          >
            <Icon name="arrowLeft" size={16} /> {back.label}
          </Link>
        )}
        <p className="eyebrow text-primary">{eyebrow}</p>
        <h1 className="display mt-2 max-w-[760px] text-[clamp(2rem,4.6vw,3.4rem)] leading-[1.03] font-extrabold tracking-[-0.05em] text-balance">
          {title}
        </h1>
        {description && <p className="mt-3 max-w-[640px] text-[0.95rem] leading-7 text-secondary">{description}</p>}
      </div>
      {action && <div className="flex flex-wrap items-center gap-3">{action}</div>}
    </header>
  );
}
