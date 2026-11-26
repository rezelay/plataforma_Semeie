using System.ComponentModel.DataAnnotations;
using Semeie.Domain.Enums;

namespace Semeie.Application.Dtos;

public sealed record CampanhaRequest
{
    /// <example>Cestas de Natal 2026</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    [StringLength(150, ErrorMessage = Comum.Mensagens.TamanhoMaximo)]
    public string Titulo { get; init; } = string.Empty;

    /// <example>Arrecadação de cestas básicas para 100 famílias da Estrutural.</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    [StringLength(1000, ErrorMessage = Comum.Mensagens.TamanhoMaximo)]
    public string Descricao { get; init; } = string.Empty;

    /// <example>CestaBasica</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    public CategoriaAlimento? Categoria { get; init; }

    /// <example>100</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    public decimal? Meta { get; init; }

    /// <example>Cestas</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    public UnidadeMedida? Unidade { get; init; }

    /// <example>Brasília</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    [StringLength(100, ErrorMessage = Comum.Mensagens.TamanhoMaximo)]
    public string Cidade { get; init; } = string.Empty;

    /// <example>2026-12-20</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    public DateOnly? DataTermino { get; init; }
}

/// <summary>Campanha com o progresso calculado a partir das doações entregues (RF25, RN10).</summary>
public sealed record CampanhaResponse(
    Guid Id,
    Guid OrganizacaoId,
    string Titulo,
    string Descricao,
    CategoriaAlimento Categoria,
    decimal Meta,
    UnidadeMedida Unidade,
    string Cidade,
    DateOnly DataTermino,
    StatusCampanha Status,
    decimal QuantidadeArrecadada,
    decimal PercentualAtingido,
    string? MotivoCancelamento,
    DateTime CriadoEm,
    string? OrganizacaoNome = null);

public sealed record NotificacaoResponse(Guid Id, Guid? DoacaoId, string Mensagem, bool Lida, DateTime CriadoEm);

/// <summary>RF26: indicadores públicos de impacto, calculados só com doações entregues (RN10).</summary>
/// <param name="DoacoesEntregues">Número de doações com status Entregue.</param>
/// <param name="QuantidadeDoada">Quantidade entregue, somada por unidade de medida.</param>
/// <param name="OrganizacoesVerificadas">Organizações verificadas na plataforma.</param>
/// <param name="OrganizacoesAtendidas">Organizações que já receberam ao menos uma doação entregue.</param>
/// <param name="CidadesAlcancadas">Cidades das organizações que receberam doações entregues.</param>
public sealed record IndicadoresImpactoResponse(
    int DoacoesEntregues,
    IReadOnlyList<TotalPorUnidade> QuantidadeDoada,
    int OrganizacoesVerificadas,
    int OrganizacoesAtendidas,
    int CidadesAlcancadas);

/// <param name="Unidade">Unidade de medida.</param>
/// <param name="Quantidade">Soma das quantidades entregues nessa unidade.</param>
public sealed record TotalPorUnidade(UnidadeMedida Unidade, decimal Quantidade);
