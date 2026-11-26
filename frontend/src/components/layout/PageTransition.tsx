import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, type ReactNode } from "react";
import { useLocation } from "react-router";

/**
 * Transição de entrada entre páginas (fade + leve subida). A cada navegação o foco vai para o
 * conteúdo principal e o título da página é anunciado, para quem navega por teclado ou leitor de tela.
 */
export function PageTransition({ children, className }: { children: ReactNode; className?: string }) {
  const { pathname } = useLocation();
  const reduzir = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const primeira = useRef(true);

  useEffect(() => {
    if (primeira.current) {
      primeira.current = false;
      return;
    }
    window.scrollTo({ top: 0 });
    ref.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <motion.div
      key={pathname}
      ref={ref}
      tabIndex={-1}
      className={className ? `${className} outline-none` : "outline-none"}
      initial={reduzir ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}
