import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/forms";
import { Icon } from "./Icon";

const controle =
  "w-full rounded-xl border border-primary/20 bg-white px-3.5 py-3 text-sm font-semibold text-primary placeholder:text-secondary/85 transition outline-none hover:border-primary focus:border-primary focus:shadow-[0_0_0_3px_rgb(230_242_90/70%)] aria-[invalid=true]:border-error disabled:bg-background disabled:opacity-70";

interface FieldBase {
  label: ReactNode;
  help?: ReactNode;
  error?: string;
  /** Mostra "(opcional)" ao lado do rótulo. */
  optional?: boolean;
  className?: string;
}

/** Rótulo, ajuda e erro ligados ao controle por id e aria-describedby. */
function FieldShell({
  id,
  label,
  help,
  error,
  optional,
  className,
  children,
}: FieldBase & { id: string; children: ReactNode }) {
  return (
    <div className={cn("grid content-start gap-1.5", className)}>
      <label htmlFor={id} className="text-[0.8rem] font-extrabold text-primary">
        {label}
        {optional && <span className="ml-1 font-semibold text-secondary">(opcional)</span>}
      </label>
      {children}
      {help && !error && (
        <p id={`${id}-ajuda`} className="text-xs leading-5 font-medium text-secondary">
          {help}
        </p>
      )}
      {error && (
        <p id={`${id}-erro`} role="alert" className="flex items-start gap-1.5 text-xs leading-5 font-bold text-error">
          <Icon name="alert" size={14} className="mt-0.5 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}

function descricao(id: string, help?: ReactNode, error?: string) {
  if (error) return `${id}-erro`;
  if (help) return `${id}-ajuda`;
  return undefined;
}

export const Input = forwardRef<HTMLInputElement, FieldBase & InputHTMLAttributes<HTMLInputElement>>(function Input(
  { label, help, error, optional, className, id: idProp, ...props },
  ref,
) {
  const gerado = useId();
  const id = idProp ?? gerado;
  return (
    <FieldShell id={id} label={label} help={help} error={error} optional={optional} className={className}>
      <input
        ref={ref}
        id={id}
        aria-invalid={!!error}
        aria-describedby={descricao(id, help, error)}
        className={controle}
        {...props}
      />
    </FieldShell>
  );
});

export const Textarea = forwardRef<HTMLTextAreaElement, FieldBase & TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ label, help, error, optional, className, id: idProp, rows = 4, ...props }, ref) {
    const gerado = useId();
    const id = idProp ?? gerado;
    return (
      <FieldShell id={id} label={label} help={help} error={error} optional={optional} className={className}>
        <textarea
          ref={ref}
          id={id}
          rows={rows}
          aria-invalid={!!error}
          aria-describedby={descricao(id, help, error)}
          className={cn(controle, "resize-y")}
          {...props}
        />
      </FieldShell>
    );
  },
);

export const Select = forwardRef<
  HTMLSelectElement,
  FieldBase & SelectHTMLAttributes<HTMLSelectElement> & { children: ReactNode }
>(function Select({ label, help, error, optional, className, id: idProp, children, ...props }, ref) {
  const gerado = useId();
  const id = idProp ?? gerado;
  return (
    <FieldShell id={id} label={label} help={help} error={error} optional={optional} className={className}>
      <div className="relative">
        <select
          ref={ref}
          id={id}
          aria-invalid={!!error}
          aria-describedby={descricao(id, help, error)}
          className={cn(controle, "appearance-none pr-10")}
          {...props}
        >
          {children}
        </select>
        <Icon
          name="chevronDown"
          size={18}
          className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-secondary"
        />
      </div>
    </FieldShell>
  );
});

/** Caixa de seleção com descrição opcional, em cartão clicável. */
export const Checkbox = forwardRef<
  HTMLInputElement,
  { label: ReactNode; description?: ReactNode; error?: string } & InputHTMLAttributes<HTMLInputElement>
>(function Checkbox({ label, description, error, className, id: idProp, ...props }, ref) {
  const gerado = useId();
  const id = idProp ?? gerado;
  return (
    <div className={cn("grid gap-1.5", className)}>
      <label
        htmlFor={id}
        className="flex cursor-pointer items-start gap-3 rounded-xl border border-primary/15 bg-white p-3.5 transition hover:border-primary has-[:checked]:border-primary has-[:checked]:bg-highlight/25"
      >
        <input
          ref={ref}
          id={id}
          type="checkbox"
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-erro` : undefined}
          className="mt-0.5 size-5 shrink-0 accent-primary"
          {...props}
        />
        <span className="grid gap-0.5">
          <span className="text-sm font-extrabold">{label}</span>
          {description && <span className="text-xs leading-5 font-medium text-secondary">{description}</span>}
        </span>
      </label>
      {error && (
        <p id={`${id}-erro`} role="alert" className="text-xs font-bold text-error">
          {error}
        </p>
      )}
    </div>
  );
});

export function FormAlert({ children, tom = "error" }: { children: ReactNode; tom?: "error" | "info" | "success" }) {
  const estilos = {
    error: "border-error/25 bg-error/7 text-error",
    info: "border-info/25 bg-info/7 text-info",
    success: "border-success/25 bg-success/8 text-[#1f5c23]",
  }[tom];
  return (
    <div
      role={tom === "error" ? "alert" : "status"}
      className={cn("flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm font-bold", estilos)}
    >
      <Icon name={tom === "error" ? "alert" : tom === "success" ? "check" : "info"} size={18} className="mt-px shrink-0" />
      <div>{children}</div>
    </div>
  );
}
