import type { ReactNode } from "react";
import { Link } from "react-router";
import heroImage from "@/assets/semeie-hero.webp";
import { Icon } from "../ui/Icon";
import { Brand } from "./Brand";
import { PageTransition } from "./PageTransition";
import { SkipLink } from "./PublicLayout";

/** Tela dividida do protótipo: apresentação verde à esquerda (desktop) e formulário à direita. */
export function AuthLayout({
  title,
  description,
  children,
  wide,
}: {
  title: ReactNode;
  description: ReactNode;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[minmax(420px,0.9fr)_minmax(520px,1.1fr)]">
      <SkipLink />
      <aside className="on-dark relative hidden flex-col justify-between overflow-hidden bg-primary p-12 text-white lg:flex">
        <div aria-hidden="true" className="hero-dots absolute inset-0 opacity-30" />
        <Brand inverse className="relative" />
        <div className="relative max-w-[520px]">
          <p className="font-serif text-2xl text-highlight italic">sobrou, doou, alimentou</p>
          <h1 className="display mt-5 text-[clamp(2.8rem,4.6vw,4.8rem)] leading-[0.98] font-extrabold tracking-[-0.06em]">
            Uma rede feita para <em>aproximar.</em>
          </h1>
          <p className="mt-6 max-w-[460px] leading-7 text-white/80">
            Doe alimentos, acompanhe cada etapa e ajude organizações verificadas da sua cidade.
          </p>
          <div className="mt-10 overflow-hidden rounded-[28px] bg-[#D9E5B4] p-2.5 shadow-[0_30px_80px_rgba(0,0,0,.28)] rotate-[-1.5deg]">
            <img src={heroImage} alt="" className="h-56 w-full rounded-[20px] object-cover" />
          </div>
        </div>
        <ul className="relative flex flex-wrap gap-x-6 gap-y-2 text-xs font-semibold text-white/75">
          <li className="flex items-center gap-2"><Icon name="shield" size={16} /> Organizações verificadas</li>
          <li className="flex items-center gap-2"><Icon name="lock" size={16} /> Dados protegidos (LGPD)</li>
        </ul>
      </aside>
      <main id="conteudo" className="grid content-center px-5 py-8 sm:px-8 lg:max-h-screen lg:overflow-y-auto lg:p-12">
        <PageTransition className={wide ? "mx-auto w-full max-w-[640px]" : "mx-auto w-full max-w-[560px]"}>
          <div className="mb-8 flex items-center justify-between">
            <Brand className="lg:hidden" />
            <Link to="/" className="inline-flex items-center gap-1.5 rounded-md text-sm font-bold hover:underline">
              <Icon name="arrowLeft" size={16} /> Voltar ao início
            </Link>
          </div>
          <div className="rounded-[1.75rem] border border-primary/10 bg-white p-6 shadow-[0_24px_80px_rgb(28_58_46/9%)] sm:p-8">
            <p className="eyebrow text-primary">Acesso Semeie</p>
            <h2 className="mt-2 text-[clamp(1.9rem,4vw,2.6rem)] font-extrabold tracking-[-0.05em]">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-secondary">{description}</p>
            {children}
          </div>
        </PageTransition>
      </main>
    </div>
  );
}
