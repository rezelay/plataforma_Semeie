using System.ComponentModel.DataAnnotations;
using Semeie.Domain.Enums;

namespace Semeie.Application.Dtos;

/// <summary>Dados para criar uma conta de doador ou de organização.</summary>
public sealed record CadastroUsuarioRequest
{
    /// <summary>Nome completo ou razão social.</summary>
    /// <example>Maria Silva</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    [StringLength(150, ErrorMessage = Comum.Mensagens.TamanhoMaximo)]
    public string Nome { get; init; } = string.Empty;

    /// <example>maria@exemplo.com</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    [EmailAddress(ErrorMessage = Comum.Mensagens.EmailInvalido)]
    [StringLength(150, ErrorMessage = Comum.Mensagens.TamanhoMaximo)]
    public string Email { get; init; } = string.Empty;

    /// <summary>Mínimo de 8 caracteres, com letras e números.</summary>
    /// <example>SenhaForte123</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    [StringLength(100, ErrorMessage = Comum.Mensagens.TamanhoMaximo)]
    public string Senha { get; init; } = string.Empty;

    /// <summary>CPF (pessoa física) ou CNPJ (empresa, restaurante). Pontuação é opcional.</summary>
    /// <example>526.018.159-06</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    [StringLength(18, ErrorMessage = Comum.Mensagens.TamanhoMaximo)]
    public string Documento { get; init; } = string.Empty;

    /// <example>Brasília</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    [StringLength(100, ErrorMessage = Comum.Mensagens.TamanhoMaximo)]
    public string Cidade { get; init; } = string.Empty;

    /// <summary>Doador ou Organizacao. Administradores não se cadastram pela API.</summary>
    /// <example>Doador</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    public PerfilUsuario? Perfil { get; init; }

    /// <summary>Obrigatório para o perfil Doador: PessoaFisica, Empresa ou Restaurante.</summary>
    /// <example>PessoaFisica</example>
    public TipoDoador? TipoDoador { get; init; }
}

public sealed record LoginRequest
{
    /// <example>admin@semeie.org</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    public string Email { get; init; } = string.Empty;

    /// <example>Admin@12345</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    public string Senha { get; init; } = string.Empty;
}

/// <summary>Token de acesso e dados do usuário autenticado.</summary>
/// <param name="Token">JWT a enviar no cabeçalho Authorization: Bearer {token}.</param>
/// <param name="ExpiraEm">Momento de expiração do token (UTC). O token é curto (15 min por padrão): o navegador o renova com o cookie HttpOnly de atualização.</param>
/// <param name="Usuario">Usuário autenticado.</param>
public sealed record LoginResponse(string Token, DateTime ExpiraEm, UsuarioResponse Usuario);

public sealed record AtualizarUsuarioRequest
{
    /// <example>Maria Silva Souza</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    [StringLength(150, ErrorMessage = Comum.Mensagens.TamanhoMaximo)]
    public string Nome { get; init; } = string.Empty;

    /// <example>maria.souza@exemplo.com</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    [EmailAddress(ErrorMessage = Comum.Mensagens.EmailInvalido)]
    [StringLength(150, ErrorMessage = Comum.Mensagens.TamanhoMaximo)]
    public string Email { get; init; } = string.Empty;

    /// <example>Taguatinga</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    [StringLength(100, ErrorMessage = Comum.Mensagens.TamanhoMaximo)]
    public string Cidade { get; init; } = string.Empty;
}

public sealed record AlterarSenhaRequest
{
    /// <example>SenhaForte123</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    public string SenhaAtual { get; init; } = string.Empty;

    /// <example>NovaSenha456</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    [StringLength(100, ErrorMessage = Comum.Mensagens.TamanhoMaximo)]
    public string NovaSenha { get; init; } = string.Empty;
}

/// <summary>Dados públicos da conta. Nunca inclui a senha nem o hash (RNF07). O documento vai mascarado (LGPD).</summary>
public sealed record UsuarioResponse(
    Guid Id,
    string Nome,
    string Email,
    string Documento,
    string Cidade,
    PerfilUsuario Perfil,
    TipoDoador? TipoDoador,
    bool Ativo,
    DateTime CriadoEm);
