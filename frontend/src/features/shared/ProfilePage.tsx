import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { z } from "zod";
import { mensagemDeErro } from "@/api/client";
import { contaApi } from "@/api/endpoints";
import { useAuth } from "@/auth/AuthContext";
import { PageHeader } from "@/components/layout/Brand";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, DescriptionList } from "@/components/ui/Card";
import { FormAlert, Input } from "@/components/ui/Field";
import { ConfirmDialog } from "@/components/ui/Modal";
import { formatarData, formatarDocumento } from "@/lib/format";
import { aplicarErrosDaApi } from "@/lib/forms";
import { perfis, tiposDoador } from "@/lib/labels";
import { useTitle } from "@/lib/useTitle";
import { email, senhaForte, textoObrigatorio } from "@/lib/validation";

const dadosSchema = z.object({ nome: textoObrigatorio(150, "O nome"), email, cidade: textoObrigatorio(100, "A cidade") });
type Dados = z.infer<typeof dadosSchema>;

const senhaSchema = z
  .object({
    senhaAtual: z.string().min(1, "Informe a senha atual."),
    novaSenha: senhaForte,
    confirmacao: z.string(),
  })
  .refine((d) => d.novaSenha === d.confirmacao, { path: ["confirmacao"], message: "As senhas não conferem." });
type Senha = z.infer<typeof senhaSchema>;

function DadosForm() {
  const { usuario, atualizarUsuario } = useAuth();
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const form = useForm<Dados>({
    resolver: zodResolver(dadosSchema),
    defaultValues: { nome: usuario!.nome, email: usuario!.email, cidade: usuario!.cidade },
  });
  const {
    register,
    formState: { errors, isSubmitting, isDirty },
  } = form;

  const enviar = form.handleSubmit(async (d) => {
    setErroGeral(null);
    try {
      const atualizado = await contaApi.atualizar(d);
      atualizarUsuario(atualizado);
      form.reset({ nome: atualizado.nome, email: atualizado.email, cidade: atualizado.cidade });
      toast.success("Dados atualizados.");
    } catch (e) {
      setErroGeral(aplicarErrosDaApi(e, form.setError, ["nome", "email", "cidade"]));
    }
  });

  return (
    <form onSubmit={enviar} noValidate className="mt-5 grid gap-4">
      <Input label="Nome" autoComplete="name" error={errors.nome?.message} {...register("nome")} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="E-mail" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
        <Input
          label="Cidade"
          autoComplete="address-level2"
          help={usuario?.perfil === "Doador" ? "Usada para sugerir organizações próximas." : undefined}
          error={errors.cidade?.message}
          {...register("cidade")}
        />
      </div>
      {erroGeral && <FormAlert>{erroGeral}</FormAlert>}
      <Button type="submit" loading={isSubmitting} disabled={!isDirty} className="w-fit">
        Salvar dados
      </Button>
    </form>
  );
}

function SenhaForm() {
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const form = useForm<Senha>({ resolver: zodResolver(senhaSchema), defaultValues: { senhaAtual: "", novaSenha: "", confirmacao: "" } });
  const {
    register,
    formState: { errors, isSubmitting },
  } = form;
  const enviar = form.handleSubmit(async (d) => {
    setErroGeral(null);
    try {
      await contaApi.alterarSenha({ senhaAtual: d.senhaAtual, novaSenha: d.novaSenha });
      form.reset();
      toast.success("Senha alterada.");
    } catch (e) {
      setErroGeral(aplicarErrosDaApi(e, form.setError, ["senhaAtual", "novaSenha"]));
    }
  });
  return (
    <form onSubmit={enviar} noValidate className="mt-5 grid gap-4">
      <Input label="Senha atual" type="password" autoComplete="current-password" error={errors.senhaAtual?.message} {...register("senhaAtual")} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Nova senha"
          type="password"
          autoComplete="new-password"
          help="8+ caracteres, com letras e números."
          error={errors.novaSenha?.message}
          {...register("novaSenha")}
        />
        <Input label="Confirme a nova senha" type="password" autoComplete="new-password" error={errors.confirmacao?.message} {...register("confirmacao")} />
      </div>
      {erroGeral && <FormAlert>{erroGeral}</FormAlert>}
      <Button type="submit" variant="dark" loading={isSubmitting} iconLeft="lock" className="w-fit">
        Alterar senha
      </Button>
    </form>
  );
}

/** RF04 e RF05: dados da conta, troca de senha e desativação. */
export function ProfilePage() {
  useTitle("Meu perfil");
  const { usuario, sair } = useAuth();
  const navigate = useNavigate();
  const [desativando, setDesativando] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const desativar = async () => {
    setCarregando(true);
    try {
      await contaApi.desativar();
      sair();
      toast.success("Sua conta foi desativada. Sentiremos sua falta!");
      navigate("/", { replace: true });
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setCarregando(false);
    }
  };

  if (!usuario) return null;
  return (
    <>
      <PageHeader
        eyebrow="Conta"
        title={
          <>
            Meu <em>perfil.</em>
          </>
        }
        description="Seus dados são usados apenas para viabilizar as doações (LGPD)."
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(280px,1fr)]">
        <div className="grid content-start gap-6">
          <Card>
            <CardHeader eyebrow="Dados pessoais" title="Informações da conta" />
            <DadosForm />
          </Card>
          <Card>
            <CardHeader eyebrow="Segurança" title="Trocar senha" />
            <SenhaForm />
          </Card>
        </div>
        <div className="grid content-start gap-6">
          <Card>
            <CardHeader eyebrow="Resumo" title={usuario.nome} />
            <DescriptionList
              className="mt-5 sm:grid-cols-1"
              itens={[
                { rotulo: "Perfil", valor: usuario.tipoDoador ? `${perfis[usuario.perfil]} · ${tiposDoador[usuario.tipoDoador].titulo}` : perfis[usuario.perfil] },
                { rotulo: "Documento", valor: formatarDocumento(usuario.documento) },
                { rotulo: "Conta criada em", valor: formatarData(usuario.criadoEm) },
              ]}
            />
            <p className="mt-4 text-xs text-secondary">O documento não pode ser alterado (RN12).</p>
          </Card>
          {usuario.perfil !== "Administrador" && (
            <Card className="border-error/25">
              <CardHeader eyebrow="Zona de atenção" title="Desativar conta" />
              <p className="mt-3 text-sm leading-6 text-secondary">
                Você perde o acesso, mas o histórico de doações é mantido. A exclusão é sempre lógica.
              </p>
              <Button variant="danger" className="mt-5" onClick={() => setDesativando(true)}>
                Desativar minha conta
              </Button>
            </Card>
          )}
        </div>
      </div>
      <ConfirmDialog
        open={desativando}
        onClose={() => {
          setDesativando(false);
          setErro(null);
        }}
        title="Desativar sua conta?"
        description="Você será desconectado e não poderá mais entrar com este e-mail."
        confirmLabel="Desativar conta"
        variant="danger"
        loading={carregando}
        error={erro}
        onConfirm={desativar}
      />
    </>
  );
}
