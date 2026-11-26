import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { Link, Outlet, useLocation } from "react-router";
import { useAuth } from "@/auth/AuthContext";
import { inicioDoPerfil } from "@/auth/perfis";
import { useDestinoQueroDoar } from "@/auth/useDestinos";
import { cn } from "@/lib/forms";
import { ButtonLink } from "../ui/Button";
import { Icon } from "../ui/Icon";
import { Brand } from "./Brand";
import { PageTransition } from "./PageTransition";

const links = [
  { to: "/#como-funciona", label: "Como funciona" },
  { to: "/campanhas", label: "Campanhas" },
  { to: "/#impacto", label: "Nosso impacto" },
  { to: "/cadastro?perfil=organizacao", label: "Sou uma organização" },
];

export function SkipLink() {
  return (
    <a
      href="#conteudo"
      className="fixed top-3 left-3 z-[100] -translate-y-24 rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-white transition focus:translate-y-0"
    >
      Pular para o conteúdo
    </a>
  );
}

function Header() {
  const [aberto, setAberto] = useState(false);
  const { usuario } = useAuth();
  const queroDoar = useDestinoQueroDoar();
  const { pathname } = useLocation();

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-primary/10 bg-background/95 backdrop-blur-md">
      <div className="mx-auto flex h-[76px] max-w-[1180px] items-center justify-between px-5 lg:px-8">
        <Brand />
        <nav aria-label="Navegação principal" className="hidden items-center gap-7 text-sm font-semibold lg:flex">
          {links.map((l) => (
            <Link
              key={l.to}
              className="nav-link"
              to={l.to}
              aria-current={l.to === pathname ? "page" : undefined}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 lg:flex">
          {usuario ? (
            <ButtonLink to={inicioDoPerfil[usuario.perfil]} variant="ghost" iconLeft="user">
              Minha área
            </ButtonLink>
          ) : (
            <ButtonLink to="/entrar" variant="ghost">
              Entrar
            </ButtonLink>
          )}
          {usuario?.perfil !== "Organizacao" && usuario?.perfil !== "Administrador" && (
            <ButtonLink to={queroDoar} icon="heart">
              Quero doar
            </ButtonLink>
          )}
        </div>
        <button
          type="button"
          aria-expanded={aberto}
          aria-controls="menu-movel"
          aria-label={aberto ? "Fechar menu" : "Abrir menu"}
          className="grid size-11 place-items-center rounded-full border border-primary/15 hover:bg-white lg:hidden"
          onClick={() => setAberto((v) => !v)}
        >
          <Icon name={aberto ? "close" : "menu"} />
        </button>
      </div>
      <AnimatePresence>
        {aberto && (
          <motion.div
            id="menu-movel"
            className="overflow-hidden border-t border-primary/10 bg-background lg:hidden"
            initial={{ height: 0 }}
            animate={{ height: "auto" }}
            exit={{ height: 0 }}
          >
            <nav aria-label="Navegação principal" className="flex flex-col gap-1 px-5 py-5 font-bold">
              {links.map((l) => (
                <Link key={l.to} to={l.to} className="rounded-xl px-3 py-3 hover:bg-white" onClick={() => setAberto(false)}>
                  {l.label}
                </Link>
              ))}
              <Link
                to={usuario ? inicioDoPerfil[usuario.perfil] : "/entrar"}
                className="mt-2 rounded-xl border border-primary/15 px-3 py-3 text-center"
                onClick={() => setAberto(false)}
              >
                {usuario ? "Minha área" : "Entrar"}
              </Link>
              <ButtonLink to={queroDoar} icon="heart" className="mt-2" onClick={() => setAberto(false)}>
                Quero doar
              </ButtonLink>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

function Footer() {
  return (
    <footer className="on-dark bg-primary-900 px-5 py-12 text-white/80">
      <div className="mx-auto grid max-w-[1180px] gap-10 text-sm md:grid-cols-[1fr_2fr] lg:px-3">
        <div>
          <Brand inverse />
          <p className="mt-3 font-serif text-base text-highlight italic">sobrou, doou, alimentou</p>
        </div>
        <nav aria-label="Rodapé" className="grid grid-cols-2 gap-x-6 gap-y-4 font-semibold sm:grid-cols-3">
          <Link className="hover:text-white" to="/#como-funciona">Como funciona</Link>
          <Link className="hover:text-white" to="/campanhas">Campanhas</Link>
          <Link className="hover:text-white" to="/#impacto">Nosso impacto</Link>
          <Link className="hover:text-white" to="/cadastro?perfil=organizacao">Sou uma organização</Link>
          <Link className="hover:text-white" to="/entrar">Entrar</Link>
          <Link className="hover:text-white" to="/cadastro">Criar conta</Link>
        </nav>
      </div>
      <div className="mx-auto mt-10 max-w-[1180px] border-t border-white/15 pt-5 text-xs lg:px-3">
        © {new Date().getFullYear()} Semeie · Projeto acadêmico — CEUB. Dados pessoais usados apenas para viabilizar a
        doação (LGPD).
      </div>
    </footer>
  );
}

export function PublicLayout() {
  const { pathname } = useLocation();
  return (
    <div className="min-h-screen overflow-x-clip bg-background text-primary">
      <SkipLink />
      <Header />
      <main id="conteudo" className={cn(pathname === "/" ? "" : "pt-[76px]")}>
        <PageTransition>
          <Outlet />
        </PageTransition>
      </main>
      <Footer />
    </div>
  );
}
