import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useSearchParams } from "react-router";
import { toast } from "sonner";
import { z } from "zod";
import { ApiError } from "@/api/client";
import type { PerfilUsuario } from "@/api/types";
import { useAuth } from "@/auth/AuthContext";
import { inicioDoPerfil } from "@/auth/perfis";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/Button";
import { FormAlert, Input } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { aplicarErrosDaApi } from "@/lib/forms";
import { useTitle } from "@/lib/useTitle";

const schema = z.object({
  email: z.string().trim().min(1, "Informe o e-mail.").email("Informe um e-mail válido."),
  senha: z.string().min(1, "Informe a senha."),
});
type Dados = z.infer<typeof schema>;

/** Contas criadas pela carga inicial da API (README). Exibidas quando VITE_MOSTRAR_DEMO não é "false". */
const demos = [
  { rotulo: "Doadora (pessoa física)", email: "maria@semeie.org", senha: "Semeie@123" },
  { rotulo: "Doador restaurante (RN13)", email: "restaurante@semeie.org", senha: "Semeie@123" },
  { rotulo: "Organização verificada", email: "banco@semeie.org", senha: "Semeie@123" },
  { rotulo: "Organização pendente", email: "instituto@semeie.org", senha: "Semeie@123" },
  { rotulo: "Administrador", email: "admin@semeie.org", senha: "Admin@12345" },
];
const mostrarDemo = import.meta.env.VITE_MOSTRAR_DEMO !== "false";

const prefixos: Record<PerfilUsuario, string> = { Doador: "/doador", Organizacao: "/organizacao", Administrador: "/admin" };

/** Só volta para a página pedida se for interna e do perfil que entrou (evita redirecionamento aberto). */
function destinoAposLogin(voltar: string | null, perfil: PerfilUsuario) {
  if (!voltar || !voltar.startsWith("/") || voltar.startsWith("//")) return inicioDoPerfil[perfil];
  const deOutroPerfil = Object.entries(prefixos).some(([p, prefixo]) => p !== perfil && voltar.startsWith(prefixo));
  return deOutroPerfil ? inicioDoPerfil[perfil] : voltar;
}

export function LoginPage() {
  useTitle("Entrar");
  const { entrar } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [verSenha, setVerSenha] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Dados>({ resolver: zodResolver(schema) });

  const enviar = handleSubmit(async ({ email, senha }) => {
    setErroGeral(null);
    try {
      const usuario = await entrar(email, senha);
      toast.success(`Olá, ${usuario.nome.split(" ")[0]}!`);
      navigate(destinoAposLogin(params.get("voltar"), usuario.perfil), { replace: true });
    } catch (erro) {
      // CA03: a API responde 401 sem dizer qual campo está errado — mostramos o mesmo aviso genérico.
      if (erro instanceof ApiError && erro.status === 401) setErroGeral(erro.message || "E-mail ou senha incorretos.");
      else setErroGeral(aplicarErrosDaApi(erro, setError, ["email", "senha"]));
    }
  });

  return (
    <AuthLayout title="Entre na sua conta" description="Que bom ter você de volta. Entre para acompanhar suas doações.">
      {params.get("voltar") && (
        <div className="mt-5">
          <FormAlert tom="info">Entre para continuar de onde parou.</FormAlert>
        </div>
      )}
      <form className="mt-7 grid gap-4" onSubmit={enviar} noValidate>
        <Input
          label="E-mail"
          type="email"
          autoComplete="email"
          placeholder="voce@email.com"
          error={errors.email?.message}
          {...register("email")}
        />
        <div className="relative">
          <Input
            label="Senha"
            type={verSenha ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Digite sua senha"
            error={errors.senha?.message}
            className="[&_input]:pr-12"
            {...register("senha")}
          />
          <button
            type="button"
            onClick={() => setVerSenha((v) => !v)}
            aria-pressed={verSenha}
            className="absolute top-[2.05rem] right-2 rounded-lg px-2 py-1.5 text-xs font-extrabold text-secondary hover:text-primary"
          >
            {verSenha ? "Ocultar" : "Mostrar"}
          </button>
        </div>
        {erroGeral && <FormAlert>{erroGeral}</FormAlert>}
        <Button type="submit" size="lg" loading={isSubmitting} className="mt-1 w-full">
          Entrar
        </Button>
        <p className="text-center text-sm font-semibold text-secondary">
          Ainda não participa?{" "}
          <Link to="/cadastro" className="font-extrabold text-primary underline underline-offset-4">
            Criar conta
          </Link>
        </p>
      </form>

      {mostrarDemo && (
        <details className="group mt-7 rounded-2xl bg-background p-4">
          <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-extrabold">
            Contas de demonstração
            <Icon name="chevronDown" size={18} className="transition group-open:rotate-180" />
          </summary>
          <p className="mt-2 text-xs text-secondary">Criadas pela carga inicial da API. Clique para preencher.</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {demos.map((d) => (
              <button
                key={d.email}
                type="button"
                onClick={() => {
                  setValue("email", d.email, { shouldValidate: true });
                  setValue("senha", d.senha, { shouldValidate: true });
                }}
                className="rounded-xl bg-white px-3 py-2.5 text-left text-xs font-bold transition hover:bg-highlight/40"
              >
                {d.rotulo}
                <span className="block font-semibold text-secondary">{d.email}</span>
              </button>
            ))}
          </div>
        </details>
      )}
    </AuthLayout>
  );
}
