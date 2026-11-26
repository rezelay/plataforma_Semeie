import { useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router";
import { campanhasApi } from "@/api/endpoints";
import { chaves, useImpacto } from "@/api/queries";
import type { CategoriaAlimento, Impacto } from "@/api/types";
import heroImage from "@/assets/semeie-hero.webp";
import impactoImage from "@/assets/impacto-distribuicao.webp";
import { useDestinoQueroDoar } from "@/auth/useDestinos";
import { ButtonLink } from "@/components/ui/Button";
import { Icon, type IconName } from "@/components/ui/Icon";
import { AnimatedNumber, Reveal } from "@/components/ui/Motion";
import { FilterChips } from "@/components/ui/Navigation";
import { CardGridSkeleton, EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { formatarNumero, plural } from "@/lib/format";
import { categorias } from "@/lib/labels";
import { useTitle } from "@/lib/useTitle";
import { CampaignCard } from "./CampaignCard";
import { useDestinoApoio } from "./campaignUtils";

function quantidadeEm(impacto: Impacto | undefined, unidade: "Kg" | "Cestas" | "Unidades") {
  return impacto?.quantidadeDoada.find((q) => q.unidade === unidade)?.quantidade ?? 0;
}

function Hero({ impacto }: { impacto?: Impacto }) {
  const queroDoar = useDestinoQueroDoar();
  const reduzir = useReducedMotion();
  const kg = quantidadeEm(impacto, "Kg");
  return (
    <section className="on-dark relative overflow-hidden bg-primary pt-32 pb-20 text-white lg:pt-40 lg:pb-28" aria-labelledby="titulo-hero">
      <div aria-hidden="true" className="hero-dots absolute inset-0 opacity-30" />
      <div className="relative mx-auto grid max-w-[1180px] items-center gap-14 px-5 lg:grid-cols-[1.05fr_.95fr] lg:px-8">
        <div>
          <motion.p
            initial={reduzir ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/8 px-4 py-2 text-xs font-bold tracking-[0.12em] text-highlight uppercase"
          >
            <span aria-hidden="true" className="size-2 rounded-full bg-highlight" />
            Solidariedade que alimenta
          </motion.p>
          {/* No protótipo o título transbordava a coluna; aqui o tamanho acompanha a largura. */}
          <motion.h1
            id="titulo-hero"
            initial={reduzir ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="display max-w-[620px] text-[clamp(2.75rem,6.4vw,4.6rem)] leading-[0.98] font-extrabold tracking-[-0.055em] text-balance"
          >
            Comida boa não se desperdiça. <em>Se compartilha.</em>
          </motion.h1>
          <motion.p
            initial={reduzir ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.25 }}
            className="mt-7 max-w-[540px] text-[1.05rem] leading-7 text-white/80"
          >
            Conectamos quem tem alimento de sobra a organizações sociais verificadas. Doe com segurança e acompanhe cada
            etapa, do cadastro à entrega.
          </motion.p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <ButtonLink to={queroDoar} size="lg" icon="arrow">
              Quero doar
            </ButtonLink>
            <ButtonLink to="/campanhas" size="lg" variant="onDark">
              Ver campanhas
            </ButtonLink>
          </div>
          <ul className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-xs font-semibold text-white/75">
            <li className="flex items-center gap-2"><Icon name="check" size={16} /> Organizações verificadas</li>
            <li className="flex items-center gap-2"><Icon name="check" size={16} /> Impacto rastreável</li>
            <li className="flex items-center gap-2"><Icon name="check" size={16} /> Resposta em até 24 h</li>
          </ul>
        </div>

        <motion.div
          initial={reduzir ? false : { opacity: 0, scale: 0.96, rotate: 0 }}
          animate={{ opacity: 1, scale: 1, rotate: 1.5 }}
          transition={{ delay: 0.15, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="relative mx-auto w-full max-w-[500px] lg:ml-auto"
        >
          <div className="overflow-hidden rounded-[32px] bg-[#D9E5B4] p-3 shadow-[0_30px_80px_rgba(0,0,0,.28)]">
            <img
              alt="Caixas com alimentos frescos e mantimentos prontos para doação"
              className="h-[380px] w-full rounded-[24px] object-cover sm:h-[500px]"
              src={heroImage}
              fetchPriority="high"
            />
          </div>
          {/* Cartões flutuantes do protótipo, agora com dados reais do painel de impacto. */}
          <motion.div
            initial={reduzir ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0, rotate: -1.5 }}
            transition={{ delay: 0.5 }}
            className="absolute -bottom-7 -left-2 flex items-center gap-3 rounded-2xl bg-white px-4 py-4 text-primary shadow-xl sm:-left-10 sm:px-5"
          >
            <span className="grid size-11 place-items-center rounded-full bg-highlight/50">
              <Icon name="heart" size={20} />
            </span>
            <div>
              <p className="text-lg leading-none font-extrabold">
                {impacto ? <AnimatedNumber value={kg} format={(n) => `${formatarNumero(n)} kg`} /> : "—"}
              </p>
              <p className="mt-1 text-xs font-semibold text-secondary">entregues pela rede</p>
            </div>
          </motion.div>
          <motion.div
            initial={reduzir ? false : { opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0, rotate: -1.5 }}
            transition={{ delay: 0.65 }}
            className="absolute top-8 -right-3 rounded-2xl bg-highlight px-4 py-3 text-primary shadow-xl sm:-right-7"
          >
            <p className="text-xs font-extrabold">
              {impacto ? plural(impacto.organizacoesVerificadas, "organização verificada", "organizações verificadas") : "Organizações verificadas"}
            </p>
            <p className="mt-0.5 text-[0.72rem] font-semibold opacity-75">
              {impacto?.organizacoesVerificadas === 1 ? "pronta para receber" : "prontas para receber"}
            </p>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

function PainelImpacto({ impacto, carregando, erro }: { impacto?: Impacto; carregando: boolean; erro: boolean }) {
  const kg = quantidadeEm(impacto, "Kg");
  const cestas = quantidadeEm(impacto, "Cestas");
  const unidadesQtd = quantidadeEm(impacto, "Unidades");
  const itens: { valor: number; rotulo: string; formato?: (n: number) => string }[] = [
    { valor: impacto?.doacoesEntregues ?? 0, rotulo: "doações entregues" },
    { valor: kg, rotulo: "kg de alimentos salvos", formato: (n) => formatarNumero(n) },
    { valor: impacto?.organizacoesVerificadas ?? 0, rotulo: "organizações verificadas" },
    { valor: impacto?.cidadesAlcancadas ?? 0, rotulo: "cidades alcançadas" },
  ];
  return (
    <section id="impacto" aria-labelledby="titulo-impacto" className="scroll-mt-20 border-b border-primary/10 bg-highlight">
      <h2 id="titulo-impacto" className="sr-only">Painel de impacto</h2>
      <div className="mx-auto grid max-w-[1180px] grid-cols-2 px-5 lg:grid-cols-4 lg:px-8">
        {itens.map((item, i) => (
          <div
            key={item.rotulo}
            className={`py-7 text-center lg:py-9 ${i % 2 === 0 ? "border-r" : ""} border-primary/15 lg:border-r lg:last:border-r-0 ${i < 2 ? "border-b lg:border-b-0" : ""}`}
          >
            {carregando ? (
              <Skeleton className="mx-auto h-9 w-20 bg-primary/10" />
            ) : (
              <strong className="block text-3xl font-extrabold tracking-[-0.04em] sm:text-4xl">
                {erro ? "—" : <AnimatedNumber value={item.valor} format={item.formato} />}
              </strong>
            )}
            <span className="mt-1.5 block text-xs font-bold tracking-[0.08em] uppercase opacity-75">{item.rotulo}</span>
          </div>
        ))}
      </div>
      <p className="pb-4 text-center text-xs font-semibold">
        {erro
          ? "Não foi possível carregar os indicadores agora."
          : `Dados reais da plataforma, contando apenas doações entregues${
              cestas || unidadesQtd
                ? ` · também ${[cestas && `${formatarNumero(cestas)} cestas`, unidadesQtd && `${formatarNumero(unidadesQtd)} unidades`]
                    .filter(Boolean)
                    .join(" e ")}`
                : ""
            } · ${plural(impacto?.organizacoesAtendidas ?? 0, "organização já atendida", "organizações já atendidas")}.`}
      </p>
    </section>
  );
}

const passos: { icon: IconName; numero: string; titulo: string; texto: string }[] = [
  { icon: "box", numero: "01", titulo: "Cadastre sua doação", texto: "Informe o alimento, a quantidade, a validade e onde buscar." },
  { icon: "map", numero: "02", titulo: "Escolha um destino", texto: "Indicamos organizações verificadas da sua cidade que aceitam esse alimento." },
  { icon: "calendar", numero: "03", titulo: "Combine a coleta", texto: "A organização responde em até 24 horas e vocês agendam a retirada." },
  { icon: "heart", numero: "04", titulo: "Acompanhe o impacto", texto: "Você recebe um aviso a cada etapa, até a entrega confirmada." },
];

function ComoFunciona() {
  return (
    <section id="como-funciona" aria-labelledby="titulo-como" className="mx-auto max-w-[1180px] scroll-mt-20 px-5 py-20 lg:px-8 lg:py-28">
      <p className="eyebrow eyebrow-line">Simples e transparente</p>
      <div className="mt-5 grid gap-8 lg:grid-cols-[.9fr_1.1fr] lg:items-end">
        <h2 id="titulo-como" className="section-title">
          Doar nunca foi <br className="hidden sm:block" />
          tão <em>fácil.</em>
        </h2>
        <p className="max-w-[520px] leading-7 text-secondary lg:ml-auto">
          Em poucos passos, sua doação sai de onde está e chega a uma organização verificada perto de você.
        </p>
      </div>
      <ol className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {passos.map((p, i) => (
          <Reveal as="li" key={p.numero} delay={i * 0.08}>
            <article className="group h-full min-h-[260px] rounded-[1.4rem] border border-primary/12 bg-white/50 p-6 transition duration-200 hover:-translate-y-1 hover:bg-white hover:shadow-[var(--shadow-lift)]">
              <div className="flex items-start justify-between">
                <span className="grid size-14 place-items-center rounded-2xl bg-highlight transition group-hover:rotate-6">
                  <Icon name={p.icon} size={25} />
                </span>
                <span className="text-sm font-extrabold text-secondary" aria-hidden="true">{p.numero}</span>
              </div>
              <h3 className="mt-10 text-xl font-extrabold tracking-[-0.025em]">{p.titulo}</h3>
              <p className="mt-3 text-sm leading-6 text-secondary">{p.texto}</p>
            </article>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}

function CampanhasDestaque() {
  const [categoria, setCategoria] = useState<CategoriaAlimento | "">("");
  const [cidade, setCidade] = useState("");
  const destinoApoio = useDestinoApoio();

  // Todas as campanhas ativas (até 50) alimentam as opções de filtro.
  const todas = useQuery({
    queryKey: [...chaves.campanhas, "ativas", "opcoes"],
    queryFn: () => campanhasApi.listarAtivas({ tamanhoPagina: 50 }),
  });
  const lista = useQuery({
    queryKey: [...chaves.campanhas, "ativas", { categoria, cidade, tamanhoPagina: 3 }],
    queryFn: () => campanhasApi.listarAtivas({ categoria: categoria || undefined, cidade: cidade || undefined, tamanhoPagina: 3 }),
  });

  const opcoesCategoria = useMemo(() => {
    const presentes = new Set(todas.data?.itens.map((c) => c.categoria));
    return [
      { value: "" as const, label: "Todas" },
      ...[...presentes].map((c) => ({ value: c, label: categorias[c] })),
    ];
  }, [todas.data]);
  const cidades = useMemo(() => [...new Set(todas.data?.itens.map((c) => c.cidade))].sort(), [todas.data]);

  return (
    <section id="campanhas" aria-labelledby="titulo-campanhas" className="scroll-mt-20 bg-white py-20 lg:py-28">
      <div className="mx-auto max-w-[1180px] px-5 lg:px-8">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div>
            <p className="eyebrow eyebrow-line">Campanhas em destaque</p>
            <h2 id="titulo-campanhas" className="section-title mt-5">
              Ajude quem está <br className="hidden sm:block" />
              precisando <em>agora.</em>
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <FilterChips label="Filtrar por categoria" options={opcoesCategoria} value={categoria} onChange={setCategoria} />
            <label className="sr-only" htmlFor="filtro-cidade-home">Filtrar por cidade</label>
            <select
              id="filtro-cidade-home"
              value={cidade}
              onChange={(e) => setCidade(e.target.value)}
              className="min-h-10 rounded-full border border-primary/18 bg-white py-2 pr-8 pl-4 text-xs font-extrabold hover:border-primary"
            >
              <option value="">Todas as cidades</option>
              {cidades.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-12" aria-live="polite" aria-busy={lista.isFetching}>
          {lista.isPending ? (
            <CardGridSkeleton />
          ) : lista.isError ? (
            <ErrorState error={lista.error} onRetry={() => lista.refetch()} />
          ) : lista.data.itens.length === 0 ? (
            <EmptyState
              icon="flag"
              title="Nenhuma campanha ativa com esses filtros"
              description="Tente outra categoria ou cidade. Você também pode doar livremente para uma organização próxima."
            />
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {lista.data.itens.map((c, i) => (
                <Reveal key={c.id} delay={i * 0.08}>
                  <CampaignCard campanha={c} destinoApoio={destinoApoio(c.id)} />
                </Reveal>
              ))}
            </div>
          )}
        </div>
        <div className="mt-10 flex justify-center">
          <ButtonLink to="/campanhas" variant="secondary" icon="arrow">
            Ver todas as campanhas
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}

function Transparencia() {
  const itens: [IconName, string][] = [
    ["shield", "Organizações verificadas pela administração"],
    ["clock", "Aviso a cada mudança de etapa"],
    ["users", "Rede local: doações vão para a sua cidade"],
  ];
  return (
    <section aria-labelledby="titulo-transparencia" className="bg-background py-20 lg:py-28">
      <div className="mx-auto grid max-w-[1180px] gap-12 px-5 lg:grid-cols-2 lg:items-center lg:px-8">
        <Reveal>
          <img
            alt="Voluntários organizando caixas de alimentos para distribuição"
            className="h-[380px] w-full rounded-[28px] object-cover sm:h-[520px]"
            src={impactoImage}
            loading="lazy"
          />
        </Reveal>
        <Reveal delay={0.1} className="lg:pl-12">
          <p className="eyebrow eyebrow-line">Do início ao destino</p>
          <h2 id="titulo-transparencia" className="section-title mt-5">
            Sua doação chega <br className="hidden sm:block" />a quem <em>precisa.</em>
          </h2>
          <p className="mt-6 max-w-[500px] leading-7 text-secondary">
            Toda organização passa por verificação antes de receber doações. Você acompanha a doação pela linha do tempo,
            da coleta até a entrega, com total transparência.
          </p>
          <ul className="mt-8 space-y-4">
            {itens.map(([icon, texto]) => (
              <li className="flex items-center gap-4 font-extrabold" key={texto}>
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white">
                  <Icon name={icon} size={19} />
                </span>
                {texto}
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}

function ChamadaFinal() {
  const queroDoar = useDestinoQueroDoar();
  return (
    <section id="organizacao" aria-labelledby="titulo-cta" className="on-dark bg-primary px-5 py-20 text-white lg:py-24">
      <Reveal className="mx-auto max-w-[900px] text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-highlight text-primary">
          <Icon name="heart" size={25} />
        </span>
        <h2 id="titulo-cta" className="mt-7 text-4xl font-extrabold tracking-[-0.045em] text-balance sm:text-5xl">
          Toda doação alimenta um futuro.
        </h2>
        <p className="mx-auto mt-5 max-w-[560px] leading-7 text-white/75">
          Faça parte de uma rede que transforma excedentes em dignidade e cuidado.
        </p>
        <p className="mt-3 font-serif text-xl text-highlight italic">sobrou, doou, alimentou</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <ButtonLink to={queroDoar} size="lg" icon="arrow">
            Quero doar
          </ButtonLink>
          <ButtonLink to="/cadastro?perfil=organizacao" size="lg" variant="onDark" iconLeft="building">
            Cadastrar minha organização
          </ButtonLink>
        </div>
      </Reveal>
    </section>
  );
}

export function HomePage() {
  const impacto = useImpacto();
  const { hash } = useLocation();

  // Links como /#impacto: o React Router não rola sozinho até a âncora.
  useEffect(() => {
    if (!hash) return;
    const alvo = document.getElementById(hash.slice(1));
    if (alvo) {
      alvo.scrollIntoView({ behavior: "smooth" });
      alvo.focus?.({ preventScroll: true });
    }
  }, [hash]);

  useTitle("Início");

  return (
    <>
      <Hero impacto={impacto.data} />
      <PainelImpacto impacto={impacto.data} carregando={impacto.isPending} erro={impacto.isError} />
      <ComoFunciona />
      <CampanhasDestaque />
      <Transparencia />
      <ChamadaFinal />
    </>
  );
}
