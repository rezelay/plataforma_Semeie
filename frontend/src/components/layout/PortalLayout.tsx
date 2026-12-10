import { NavLink, Outlet, useNavigate } from "react-router";
import { useMinhaOrganizacao, useNaoLidas } from "@/api/queries";
import type { PerfilUsuario } from "@/api/types";
import { useAuth } from "@/auth/AuthContext";
import { iniciais } from "@/lib/format";
import { cn } from "@/lib/forms";
import { Avatar } from "../ui/Card";
import { Icon, type IconName } from "../ui/Icon";
import { Brand } from "./Brand";
import { PageTransition } from "./PageTransition";
import { SkipLink } from "./PublicLayout";

interface ItemMenu {
  to: string;
  label: string;
  icon: IconName;
  end?: boolean;
  badge?: "notificacoes";
}

const menus: Record<PerfilUsuario, { titulo: string; itens: ItemMenu[] }> = {
  Doador: {
    titulo: "Área do doador",
    itens: [
      { to: "/doador", label: "Painel", icon: "home", end: true },
      { to: "/doador/doacoes/nova", label: "Nova doação", icon: "plus" },
      { to: "/doador/doacoes", label: "Minhas doações", icon: "box", end: true },
      { to: "/campanhas", label: "Campanhas", icon: "flag" },
      { to: "/doador/notificacoes", label: "Notificações", icon: "bell", badge: "notificacoes" },
      { to: "/doador/perfil", label: "Meu perfil", icon: "user" },
    ],
  },
  Organizacao: {
    titulo: "Organização",
    itens: [
      { to: "/organizacao", label: "Painel", icon: "home", end: true },
      { to: "/organizacao/doacoes", label: "Doações recebidas", icon: "box" },
      { to: "/organizacao/campanhas", label: "Minhas campanhas", icon: "flag" },
      { to: "/organizacao/cadastro", label: "Dados da organização", icon: "building" },
      { to: "/organizacao/notificacoes", label: "Notificações", icon: "bell", badge: "notificacoes" },
      { to: "/organizacao/perfil", label: "Meu perfil", icon: "user" },
    ],
  },
  Administrador: {
    titulo: "Administração",
    itens: [
      { to: "/admin", label: "Verificação", icon: "shield", end: true },
      { to: "/admin/organizacoes", label: "Organizações", icon: "building" },
      { to: "/admin/usuarios", label: "Usuários", icon: "users" },
      { to: "/admin/doacoes", label: "Doações", icon: "box" },
      { to: "/admin/campanhas", label: "Campanhas", icon: "flag" },
      { to: "/admin/perfil", label: "Meu perfil", icon: "user" },
    ],
  },
};

function Contador({ valor }: { valor: number | undefined }) {
  if (!valor) return null;
  return (
    <span className="ml-auto grid min-w-6 place-items-center rounded-full bg-highlight px-1.5 text-[0.7rem] font-extrabold text-primary">
      {valor > 99 ? "99+" : valor}
      <span className="sr-only"> não lidas</span>
    </span>
  );
}

export function PortalLayout({ perfil }: { perfil: PerfilUsuario }) {
  const { usuario, sair } = useAuth();
  const navigate = useNavigate();
  const menu = menus[perfil];
  const naoLidas = useNaoLidas(perfil !== "Administrador");
  const organizacao = useMinhaOrganizacao(perfil === "Organizacao");
  const nomeExibido = perfil === "Organizacao" && organizacao.data ? organizacao.data.nome : (usuario?.nome ?? "");

  const encerrar = () => {
    sair("Você saiu da sua conta.");
    navigate("/entrar");
  };

  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[272px_minmax(0,1fr)]">
      <SkipLink />
      <aside className="on-dark sticky top-0 hidden h-screen flex-col bg-primary px-5 py-6 text-white lg:flex">
        <Brand inverse to="/" />
        <p className="mt-10 px-3 text-[0.7rem] font-extrabold tracking-[0.12em] text-white/60 uppercase">{menu.titulo}</p>
        <nav aria-label="Menu da área logada" className="mt-3 grid gap-1">
          {menu.itens.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold transition",
                  isActive
                    ? "bg-white/12 text-white shadow-[inset_3px_0_var(--color-highlight)]"
                    : "text-white/75 hover:bg-white/8 hover:text-white",
                )
              }
            >
              <Icon name={item.icon} size={18} />
              {item.label}
              {item.badge && <Contador valor={naoLidas.data} />}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto flex items-center gap-3 border-t border-white/12 px-1 pt-5">
          <Avatar texto={iniciais(nomeExibido || "?")} />
          <div className="grid min-w-0 gap-0.5">
            <strong className="truncate text-sm">{nomeExibido}</strong>
            <span className="truncate text-xs text-white/60">{usuario?.email}</span>
          </div>
          <button
            type="button"
            onClick={encerrar}
            data-testid="botao-sair"
            aria-label="Sair da conta"
            title="Sair"
            className="ml-auto grid size-10 shrink-0 place-items-center rounded-full text-white/75 hover:bg-white/10 hover:text-white"
          >
            <Icon name="logout" size={18} />
          </button>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 border-b border-primary/10 bg-white/95 backdrop-blur lg:hidden">
          <div className="flex h-16 items-center justify-between px-4">
            <Brand />
            <div className="flex items-center gap-2">
              <Avatar texto={iniciais(nomeExibido || "?")} className="size-9" />
              <button
                type="button"
                onClick={encerrar}
                data-testid="botao-sair"
                className="rounded-full px-3 py-2 text-xs font-extrabold hover:bg-primary/6"
              >
                Sair
              </button>
            </div>
          </div>
          <nav aria-label="Menu da área logada" className="scrollbar-none relative flex gap-1.5 overflow-x-auto px-4 pb-3">
            {menu.itens.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    "flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2.5 text-xs font-extrabold",
                    isActive ? "bg-primary text-white" : "bg-background text-primary",
                  )
                }
              >
                {item.label}
                {item.badge && <Contador valor={naoLidas.data} />}
              </NavLink>
            ))}
          </nav>
        </header>
        <main id="conteudo" className="mx-auto w-full max-w-[1240px] px-4 pt-7 pb-16 sm:px-6 lg:px-12 lg:pt-12">
          <PageTransition>
            <Outlet />
          </PageTransition>
        </main>
      </div>
    </div>
  );
}
