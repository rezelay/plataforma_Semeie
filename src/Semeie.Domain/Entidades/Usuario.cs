using Semeie.Domain.Comum;
using Semeie.Domain.Enums;
using Semeie.Domain.Excecoes;

namespace Semeie.Domain.Entidades;

/// <summary>Conta de acesso: doador, representante de organização ou administrador.</summary>
public sealed class Usuario : Entidade
{
    public string Nome { get; private set; } = null!;
    public string Email { get; private set; } = null!;
    public string SenhaHash { get; private set; } = null!;
    public string Documento { get; private set; } = null!;
    public string Cidade { get; private set; } = null!;
    public PerfilUsuario Perfil { get; private set; }
    public TipoDoador? TipoDoador { get; private set; }
    public bool Ativo { get; private set; }

    private Usuario() { }

    public static Usuario Criar(DadosUsuario dados, string senhaHash, DateTime agora)
    {
        var perfil = Guarda.EnumValido(dados.Perfil, "perfil");
        var tipoDoador = ValidarTipoDoador(perfil, dados.TipoDoador);
        var usuario = new Usuario
        {
            Perfil = perfil,
            TipoDoador = tipoDoador,
            Documento = ValidarDocumento(dados.Documento, perfil, tipoDoador),
            SenhaHash = senhaHash,
            Ativo = true,
            CriadoEm = agora
        };
        usuario.AtualizarDados(dados.Nome, dados.Email, dados.Cidade);
        return usuario;
    }

    /// <summary>RF04: atualização dos próprios dados.</summary>
    public void AtualizarDados(string nome, string email, string cidade)
    {
        Nome = Guarda.TextoObrigatorio(nome, "nome", 150);
        Email = NormalizarEmail(email);
        Cidade = Guarda.TextoObrigatorio(cidade, "cidade", 100);
    }

    public void AlterarSenha(string novoHash) => SenhaHash = novoHash;

    /// <summary>RF05: desativação da conta (exclusão lógica). LGPD: os dados pessoais são anonimizados.</summary>
    public void Desativar()
    {
        if (!Ativo)
            throw new ConflitoException("A conta já está desativada.");

        Ativo = false;
        AnonimizarDados();
    }

    /// <summary>
    /// LGPD: remove os dados pessoais (nome, e-mail, CPF/CNPJ, cidade) e mantém só o necessário para
    /// preservar o histórico (id, perfil, datas). Idempotente. Libera e-mail e documento para novo cadastro.
    /// </summary>
    public void AnonimizarDados()
    {
        Nome = "Usuário removido";
        Email = $"removido-{Id:N}@anonimo.invalid";
        Documento = string.Empty;
        Cidade = "Não informada";
    }

    public static string NormalizarEmail(string? email)
    {
        var texto = Guarda.TextoObrigatorio(email, "email", 150).ToLowerInvariant();
        var arroba = texto.IndexOf('@');
        if (arroba <= 0 || arroba == texto.Length - 1 || texto.Contains(' '))
            throw new ValidacaoException("email", "E-mail em formato inválido.");

        return texto;
    }

    private static TipoDoador? ValidarTipoDoador(PerfilUsuario perfil, TipoDoador? tipo)
    {
        if (perfil != PerfilUsuario.Doador)
            return null;

        if (tipo is null)
            throw new ValidacaoException("tipoDoador", "Informe o tipo de doador: PessoaFisica, Empresa ou Restaurante.");

        return Guarda.EnumValido(tipo.Value, "tipoDoador");
    }

    private static string ValidarDocumento(string documento, PerfilUsuario perfil, TipoDoador? tipo)
    {
        var digitos = DocumentoFiscal.Normalizar(documento);
        var valido = (perfil, tipo) switch
        {
            (PerfilUsuario.Doador, Enums.TipoDoador.PessoaFisica) => DocumentoFiscal.CpfValido(digitos),
            (PerfilUsuario.Doador, _) => DocumentoFiscal.CnpjValido(digitos),
            _ => DocumentoFiscal.CpfValido(digitos) || DocumentoFiscal.CnpjValido(digitos)
        };

        if (!valido)
            throw new ValidacaoException("documento", MensagemDocumentoInvalido(perfil, tipo));

        return digitos;
    }

    private static string MensagemDocumentoInvalido(PerfilUsuario perfil, TipoDoador? tipo) => (perfil, tipo) switch
    {
        (PerfilUsuario.Doador, Enums.TipoDoador.PessoaFisica) => "Doador pessoa física deve informar um CPF válido.",
        (PerfilUsuario.Doador, _) => "Doador empresa ou restaurante deve informar um CNPJ válido.",
        _ => "Informe um CPF ou CNPJ válido."
    };
}

/// <summary>Dados informados no cadastro de um usuário.</summary>
public sealed record DadosUsuario(
    string Nome,
    string Email,
    string Documento,
    string Cidade,
    PerfilUsuario Perfil,
    TipoDoador? TipoDoador);
