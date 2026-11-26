import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Link, useNavigate, useSearchParams } from "react-router";
import { toast } from "sonner";
import { z } from "zod";
import { authApi, organizacoesApi } from "@/api/endpoints";
import type { TipoDoador } from "@/api/types";
import { useAuth } from "@/auth/AuthContext";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Button, ButtonLink } from "@/components/ui/Button";
import { FormAlert, Input } from "@/components/ui/Field";
import { Icon, type IconName } from "@/components/ui/Icon";
import { aplicarErrosDaApi, cn } from "@/lib/forms";
import { tiposDoador } from "@/lib/labels";
import { useTitle } from "@/lib/useTitle";
import { cnpjValido, cpfValido, email, senhaForte, textoObrigatorio } from "@/lib/validation";
import { OrgFormFields } from "../organization/OrgFormFields";
import { camposOrg, formularioParaOrg, orgParaFormulario, orgSchema, type OrgDados } from "../organization/orgForm";

type TipoConta = "doador" | "organizacao";

const contaSchema = z
  .object({
    nome: textoObrigatorio(150, "O nome"),
    email,
    senha: senhaForte,
    documento: z.string().trim().min(1, "Informe o documento."),
    cidade: textoObrigatorio(100, "A cidade"),
    tipoDoador: z.enum(["PessoaFisica", "Empresa", "Restaurante"]).nullable(),
  })
  .superRefine((d, ctx) => {
    // Mesma regra do domínio: PF usa CPF; empresa e restaurante usam CNPJ; responsável por organização, CPF ou CNPJ.
    const ok =
      d.tipoDoador === "PessoaFisica"
        ? cpfValido(d.documento)
        : d.tipoDoador
          ? cnpjValido(d.documento)
          : cpfValido(d.documento) || cnpjValido(d.documento);
    if (!ok) {
      const doc = d.tipoDoador === "PessoaFisica" ? "CPF" : d.tipoDoador ? "CNPJ" : "CPF ou CNPJ";
      ctx.addIssue({ code: "custom", path: ["documento"], message: `Informe um ${doc} válido.` });
    }
  });
type ContaDados = z.infer<typeof contaSchema>;
const camposConta = ["nome", "email", "senha", "documento", "cidade", "tipoDoador"] as const;

function OpcaoCartao({
  ativo,
  onClick,
  icone,
  titulo,
  descricao,
}: {
  ativo: boolean;
  onClick: () => void;
  icone: IconName;
  titulo: string;
  descricao: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={ativo}
      onClick={onClick}
      className={cn(
        "flex items-start gap-3 rounded-2xl border p-4 text-left transition",
        ativo ? "border-primary bg-highlight/30 shadow-[inset_0_0_0_1px_var(--color-primary)]" : "border-primary/15 hover:border-primary",
      )}
    >
      <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", ativo ? "bg-primary text-white" : "bg-background")}>
        <Icon name={icone} size={19} />
      </span>
      <span className="grid gap-0.5">
        <strong className="text-sm">{titulo}</strong>
        <span className="text-xs leading-5 text-secondary">{descricao}</span>
      </span>
    </button>
  );
}

function Etapas({ atual }: { atual: 1 | 2 }) {
  return (
    <ol className="mt-6 flex items-center gap-3 text-xs font-extrabold" aria-label="Etapas do cadastro">
      {["Responsável", "Organização"].map((rotulo, i) => {
        const n = i + 1;
        const feito = n < atual;
        return (
          <li key={rotulo} className="flex items-center gap-2" aria-current={n === atual ? "step" : undefined}>
            <span
              className={cn(
                "grid size-7 place-items-center rounded-full border-2",
                n === atual ? "border-primary bg-highlight" : feito ? "border-primary bg-primary text-white" : "border-track text-secondary",
              )}
            >
              {feito ? <Icon name="check" size={14} /> : n}
            </span>
            <span className={n === atual ? "" : "text-secondary"}>{rotulo}</span>
            {n === 1 && <span aria-hidden="true" className="h-0.5 w-8 rounded bg-track" />}
          </li>
        );
      })}
    </ol>
  );
}

export function SignupPage() {
  useTitle("Criar conta");
  const [params] = useSearchParams();
  const [tipo, setTipo] = useState<TipoConta>(params.get("perfil") === "organizacao" ? "organizacao" : "doador");
  const [etapa, setEtapa] = useState<1 | 2>(1);
  const [contaCriada, setContaCriada] = useState(false);
  const [concluido, setConcluido] = useState(false);
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const { entrar } = useAuth();
  const navigate = useNavigate();

  const conta = useForm<ContaDados>({
    resolver: zodResolver(contaSchema),
    defaultValues: { nome: "", email: "", senha: "", documento: "", cidade: "", tipoDoador: "PessoaFisica" },
  });
  const org = useForm<OrgDados>({ resolver: zodResolver(orgSchema), defaultValues: orgParaFormulario() });
  const tipoDoador = useWatch({ control: conta.control, name: "tipoDoador" });

  const escolherTipo = (novo: TipoConta) => {
    setTipo(novo);
    setEtapa(1);
    setErroGeral(null);
    conta.setValue("tipoDoador", novo === "doador" ? "PessoaFisica" : null);
    conta.clearErrors();
  };

  const criarConta = async (d: ContaDados) => {
    await authApi.cadastrar({
      nome: d.nome,
      email: d.email,
      senha: d.senha,
      documento: d.documento,
      cidade: d.cidade,
      perfil: tipo === "doador" ? "Doador" : "Organizacao",
      tipoDoador: tipo === "doador" ? d.tipoDoador : null,
    });
    await entrar(d.email, d.senha);
  };

  const enviarConta = conta.handleSubmit(async (d) => {
    setErroGeral(null);
    if (tipo === "organizacao") {
      // A conta só é criada no fim, junto da organização; aqui só avançamos de etapa.
      if (!org.getValues("cidade")) org.setValue("cidade", d.cidade);
      setEtapa(2);
      return;
    }
    try {
      await criarConta(d);
      toast.success("Conta criada! Bem-vindo(a) ao Semeie.");
      navigate("/doador", { replace: true });
    } catch (erro) {
      setErroGeral(aplicarErrosDaApi(erro, conta.setError, camposConta));
    }
  });

  const enviarOrg = org.handleSubmit(async (d) => {
    setErroGeral(null);
    if (!contaCriada) {
      try {
        await criarConta(conta.getValues());
        setContaCriada(true);
      } catch (erro) {
        // Erro nos dados da conta (ex.: e-mail já usado): volta à etapa 1 com o campo marcado.
        setEtapa(1);
        setErroGeral(aplicarErrosDaApi(erro, conta.setError, camposConta));
        return;
      }
    }
    try {
      await organizacoesApi.solicitar(formularioParaOrg(d));
      setConcluido(true);
    } catch (erro) {
      setErroGeral(
        aplicarErrosDaApi(erro, org.setError, camposOrg) ??
          "Sua conta foi criada. Corrija os dados da organização e envie novamente.",
      );
    }
  });

  if (concluido) {
    return (
      <AuthLayout title="Cadastro em análise" description="Recebemos os dados da sua organização.">
        <div className="grid justify-items-center gap-4 pt-8 pb-2 text-center">
          <motion.span
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 16 }}
            className="grid size-20 place-items-center rounded-full bg-highlight"
          >
            <Icon name="check" size={38} />
          </motion.span>
          <h3 className="text-2xl font-extrabold">Tudo certo por aqui!</h3>
          <p className="max-w-[420px] text-sm leading-7 text-secondary">
            A administração vai conferir as informações. Enquanto a verificação não termina, sua organização ainda não
            recebe doações nem cria campanhas (RN01). Você verá o resultado no seu painel.
          </p>
          <ButtonLink to="/organizacao" icon="arrow" className="mt-2">
            Ir para o painel
          </ButtonLink>
        </div>
      </AuthLayout>
    );
  }

  const tipoInfo = tipoDoador ? tiposDoador[tipoDoador] : null;

  return (
    <AuthLayout
      wide
      title="Crie sua conta"
      description="Escolha como quer participar. Seus dados são usados apenas para viabilizar as doações."
    >
      <div role="radiogroup" aria-label="Como você quer participar" className="mt-6 grid gap-3 sm:grid-cols-2">
        <OpcaoCartao
          ativo={tipo === "doador"}
          onClick={() => escolherTipo("doador")}
          icone="heart"
          titulo="Quero doar"
          descricao="Pessoas, empresas e restaurantes"
        />
        <OpcaoCartao
          ativo={tipo === "organizacao"}
          onClick={() => escolherTipo("organizacao")}
          icone="building"
          titulo="Sou uma organização"
          descricao="Para quem recebe e distribui"
        />
      </div>

      {tipo === "organizacao" && <Etapas atual={etapa} />}

      <AnimatePresence mode="wait" initial={false}>
        {etapa === 1 ? (
          <motion.form
            key={`conta-${tipo}`}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.25 }}
            className="mt-7 grid gap-4"
            onSubmit={enviarConta}
            noValidate
          >
            {tipo === "doador" && (
              <fieldset>
                <legend className="mb-2 text-[0.8rem] font-extrabold">Tipo de doador</legend>
                <div role="radiogroup" aria-label="Tipo de doador" className="grid gap-2 sm:grid-cols-3">
                  {(Object.keys(tiposDoador) as TipoDoador[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      role="radio"
                      aria-checked={tipoDoador === t}
                      onClick={() => {
                        conta.setValue("tipoDoador", t);
                        if (conta.formState.errors.documento) conta.trigger("documento");
                      }}
                      className={cn(
                        "rounded-xl border px-3 py-3 text-left transition",
                        tipoDoador === t ? "border-primary bg-highlight/30" : "border-primary/15 hover:border-primary",
                      )}
                    >
                      <strong className="block text-sm">{tiposDoador[t].titulo}</strong>
                      <span className="text-xs text-secondary">{tiposDoador[t].descricao}</span>
                    </button>
                  ))}
                </div>
                {tipoDoador === "Restaurante" && (
                  <p className="mt-2 text-xs leading-5 text-secondary">
                    Restaurantes doam apenas alimentos preparados há no máximo 1 dia, não vendidos e expostos em vitrine (RN13).
                  </p>
                )}
              </fieldset>
            )}

            <Input
              label={tipo === "organizacao" ? "Nome do responsável" : tipoDoador === "PessoaFisica" ? "Nome completo" : "Razão social"}
              autoComplete="name"
              placeholder={tipo === "organizacao" ? "Quem vai cuidar da conta" : "Como devemos chamar você?"}
              error={conta.formState.errors.nome?.message}
              {...conta.register("nome")}
            />
            <Input
              label="E-mail"
              type="email"
              autoComplete="email"
              placeholder="voce@email.com"
              help="Você vai usar este e-mail para entrar."
              error={conta.formState.errors.email?.message}
              {...conta.register("email")}
            />
            <Input
              label="Senha"
              type="password"
              autoComplete="new-password"
              placeholder="Crie uma senha"
              help="Pelo menos 8 caracteres, com letras e números."
              error={conta.formState.errors.senha?.message}
              {...conta.register("senha")}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label={tipo === "organizacao" ? "CPF ou CNPJ do responsável" : (tipoInfo?.documento ?? "Documento")}
                inputMode="numeric"
                placeholder={tipoInfo?.documento === "CNPJ" ? "00.000.000/0000-00" : "000.000.000-00"}
                help="Cada documento só pode ter uma conta."
                error={conta.formState.errors.documento?.message}
                {...conta.register("documento")}
              />
              <Input
                label="Cidade"
                autoComplete="address-level2"
                placeholder="Ex.: Brasília"
                help={tipo === "doador" ? "Indicamos organizações desta cidade." : undefined}
                error={conta.formState.errors.cidade?.message}
                {...conta.register("cidade")}
              />
            </div>
            {erroGeral && <FormAlert>{erroGeral}</FormAlert>}
            <Button type="submit" size="lg" loading={conta.formState.isSubmitting} icon="arrow" className="mt-2 w-full">
              {tipo === "organizacao" ? "Continuar" : "Criar conta"}
            </Button>
          </motion.form>
        ) : (
          <motion.form
            key="org"
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.25 }}
            className="mt-7 grid gap-5"
            onSubmit={enviarOrg}
            noValidate
          >
            <OrgFormFields form={org} />
            {erroGeral && <FormAlert>{erroGeral}</FormAlert>}
            <div className="flex flex-col-reverse gap-3 sm:flex-row">
              {!contaCriada && (
                <Button variant="secondary" iconLeft="arrowLeft" onClick={() => setEtapa(1)}>
                  Voltar
                </Button>
              )}
              <Button type="submit" size="lg" loading={org.formState.isSubmitting} className="flex-1">
                Enviar para verificação
              </Button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      <p className="mt-6 text-center text-sm font-semibold text-secondary">
        Já tem conta?{" "}
        <Link to="/entrar" className="font-extrabold text-primary underline underline-offset-4">
          Entrar
        </Link>
      </p>
    </AuthLayout>
  );
}
