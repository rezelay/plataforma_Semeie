import { motion, useReducedMotion } from "framer-motion";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { useTitle } from "@/lib/useTitle";

export function NotFoundPage() {
  useTitle("Página não encontrada");
  const reduzir = useReducedMotion();
  return (
    <section className="mx-auto grid min-h-[70vh] max-w-[760px] place-items-center content-center px-5 py-20 text-center">
      <motion.span
        aria-hidden="true"
        className="grid size-24 place-items-center rounded-full bg-highlight"
        animate={reduzir ? undefined : { rotate: [0, -8, 8, 0] }}
        transition={{ duration: 2.4, repeat: Infinity, repeatDelay: 1 }}
      >
        <Icon name="leaf" size={44} />
      </motion.span>
      <p className="eyebrow mt-8 text-accent-strong">Erro 404</p>
      <h1 className="section-title mt-3">
        Esta página ainda <em>não brotou.</em>
      </h1>
      <p className="mt-5 max-w-md leading-7 text-secondary">
        O endereço pode ter mudado ou estar incorreto. Que tal voltar ao início ou ver as campanhas ativas?
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <ButtonLink to="/" iconLeft="home">
          Voltar ao início
        </ButtonLink>
        <ButtonLink to="/campanhas" variant="secondary">
          Ver campanhas
        </ButtonLink>
      </div>
    </section>
  );
}
