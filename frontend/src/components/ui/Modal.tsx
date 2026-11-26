import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/forms";
import { Button, IconButton, type ButtonVariant } from "./Button";
import { Textarea } from "./Field";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  eyebrow?: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
}

const FOCAVEIS =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Diálogo acessível: foco preso, Esc fecha, foco volta ao gatilho, rolagem do fundo travada. */
export function Modal({ open, onClose, title, eyebrow, description, children, footer, size = "md" }: ModalProps) {
  const painel = useRef<HTMLDivElement>(null);
  const tituloId = useId();
  const descricaoId = useId();
  // Guarda o onClose mais recente sem reiniciar o efeito (o pai costuma passar uma função nova a cada render).
  const fechar = useRef(onClose);
  useEffect(() => {
    fechar.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const anterior = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    const foco = window.setTimeout(() => {
      const alvo = painel.current?.querySelector<HTMLElement>("[data-autofocus]") ??
        painel.current?.querySelector<HTMLElement>(FOCAVEIS);
      alvo?.focus();
    }, 30);

    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        fechar.current();
      }
      if (e.key === "Tab" && painel.current) {
        const itens = Array.from(painel.current.querySelectorAll<HTMLElement>(FOCAVEIS));
        if (itens.length === 0) return;
        const primeiro = itens[0];
        const ultimo = itens[itens.length - 1];
        if (e.shiftKey && document.activeElement === primeiro) {
          e.preventDefault();
          ultimo.focus();
        } else if (!e.shiftKey && document.activeElement === ultimo) {
          e.preventDefault();
          primeiro.focus();
        }
      }
    };
    document.addEventListener("keydown", aoTeclar);
    return () => {
      window.clearTimeout(foco);
      document.removeEventListener("keydown", aoTeclar);
      document.body.style.overflow = "";
      anterior?.focus?.();
    };
  }, [open]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 grid place-items-end bg-primary-900/70 backdrop-blur-sm sm:place-items-center sm:p-5"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            ref={painel}
            role="dialog"
            aria-modal="true"
            aria-labelledby={tituloId}
            aria-describedby={description ? descricaoId : undefined}
            className={cn(
              "max-h-[92vh] w-full overflow-y-auto rounded-t-[28px] bg-background p-6 shadow-2xl sm:rounded-[28px] sm:p-8",
              { sm: "max-w-[440px]", md: "max-w-[540px]", lg: "max-w-[720px]" }[size],
            )}
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 30, opacity: 0, scale: 0.98 }}
            transition={{ type: "spring", damping: 28, stiffness: 320 }}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                {eyebrow && <p className="eyebrow text-primary">{eyebrow}</p>}
                <h2 id={tituloId} className="mt-1 text-2xl font-extrabold tracking-[-0.035em]">
                  {title}
                </h2>
              </div>
              <IconButton label="Fechar" icon="close" onClick={onClose} className="size-10" />
            </div>
            {description && (
              <p id={descricaoId} className="mt-3 text-sm leading-6 text-secondary">
                {description}
              </p>
            )}
            {children && <div className="mt-6">{children}</div>}
            {footer && <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/**
 * Confirmação de ação, com campo de motivo opcional ou obrigatório
 * (recusa, cancelamento, reprovação). Erro da API aparece junto ao campo.
 */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  variant = "dark",
  loading,
  motivo,
  error,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: (motivo: string) => void;
  title: ReactNode;
  description?: ReactNode;
  confirmLabel: string;
  variant?: ButtonVariant;
  loading?: boolean;
  motivo?: { label: string; obrigatorio: boolean; placeholder?: string; help?: string };
  error?: string | null;
}) {
  const [texto, setTexto] = useState("");
  const [erroLocal, setErroLocal] = useState<string | null>(null);

  // Limpa o campo cada vez que o diálogo abre (ajuste de estado durante o render, sem efeito).
  const [abertoAntes, setAbertoAntes] = useState(open);
  if (open !== abertoAntes) {
    setAbertoAntes(open);
    if (open) {
      setTexto("");
      setErroLocal(null);
    }
  }

  const confirmar = () => {
    if (motivo?.obrigatorio && !texto.trim()) {
      setErroLocal("Informe o motivo.");
      return;
    }
    onConfirm(texto.trim());
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Voltar
          </Button>
          <Button variant={variant} onClick={confirmar} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {motivo && (
        <Textarea
          data-autofocus
          label={motivo.label}
          optional={!motivo.obrigatorio}
          placeholder={motivo.placeholder}
          help={motivo.help}
          rows={3}
          maxLength={500}
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value);
            setErroLocal(null);
          }}
          error={erroLocal ?? error ?? undefined}
        />
      )}
      {!motivo && error && <p role="alert" className="text-sm font-bold text-error">{error}</p>}
    </Modal>
  );
}
