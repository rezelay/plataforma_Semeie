using System.ComponentModel.DataAnnotations;
using Semeie.Domain.Enums;

namespace Semeie.Application.Dtos;

/// <summary>Dados institucionais da organização.</summary>
public sealed record OrganizacaoRequest
{
    /// <example>Banco de Alimentos Asa Norte</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    [StringLength(150, ErrorMessage = Comum.Mensagens.TamanhoMaximo)]
    public string Nome { get; init; } = string.Empty;

    /// <example>19.935.181/0001-76</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    [StringLength(18, ErrorMessage = Comum.Mensagens.TamanhoMaximo)]
    public string Cnpj { get; init; } = string.Empty;

    /// <example>SCLN 210, Bloco B, Asa Norte</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    [StringLength(300, ErrorMessage = Comum.Mensagens.TamanhoMaximo)]
    public string Endereco { get; init; } = string.Empty;

    /// <example>Brasília</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    [StringLength(100, ErrorMessage = Comum.Mensagens.TamanhoMaximo)]
    public string Cidade { get; init; } = string.Empty;

    /// <summary>Telefone ou e-mail de contato.</summary>
    /// <example>(61) 99999-0000</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    [StringLength(150, ErrorMessage = Comum.Mensagens.TamanhoMaximo)]
    public string Contato { get; init; } = string.Empty;

    /// <summary>Categorias de alimento que a organização recebe.</summary>
    /// <example>["Graos", "Hortifruti", "CestaBasica"]</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    public List<CategoriaAlimento> CategoriasAceitas { get; init; } = [];
}

public sealed record OrganizacaoResponse(
    Guid Id,
    string Nome,
    string Cnpj,
    string Endereco,
    string Cidade,
    string Contato,
    IReadOnlyList<CategoriaAlimento> CategoriasAceitas,
    StatusOrganizacao Status,
    string? MotivoReprovacao,
    DateTime CriadoEm,
    DateTime? AnalisadaEm);

/// <summary>Justificativa obrigatória de uma recusa, reprovação ou cancelamento.</summary>
public sealed record MotivoRequest
{
    /// <example>Documentação incompleta: falta o comprovante de endereço.</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    [StringLength(500, ErrorMessage = Comum.Mensagens.TamanhoMaximo)]
    public string Motivo { get; init; } = string.Empty;
}
