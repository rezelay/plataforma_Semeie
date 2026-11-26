using System.ComponentModel.DataAnnotations;
using Semeie.Domain.Enums;

namespace Semeie.Application.Dtos;

/// <summary>Dados do alimento doado.</summary>
public sealed record DoacaoRequest
{
    /// <example>Arroz tipo 1, pacotes de 5 kg fechados</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    [StringLength(500, ErrorMessage = Comum.Mensagens.TamanhoMaximo)]
    public string Descricao { get; init; } = string.Empty;

    /// <example>Graos</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    public CategoriaAlimento? Categoria { get; init; }

    /// <summary>RN04: deve ser maior que zero.</summary>
    /// <example>20</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    public decimal? Quantidade { get; init; }

    /// <summary>RN04: Kg, Unidades ou Cestas.</summary>
    /// <example>Kg</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    public UnidadeMedida? Unidade { get; init; }

    /// <summary>RN02: não pode estar vencida.</summary>
    /// <example>2027-06-30</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    public DateOnly? DataValidade { get; init; }

    /// <summary>RN03: se perecível, a validade deve permitir a coleta em até 48 horas.</summary>
    /// <example>false</example>
    public bool Perecivel { get; init; }

    /// <summary>RN13: obrigatório para restaurantes. Momento em que o alimento foi preparado.</summary>
    /// <example>null</example>
    public DateTimeOffset? PreparadoEm { get; init; }

    /// <summary>RN13: restaurantes só doam alimento não vendido que ficou exposto em vitrine.</summary>
    /// <example>false</example>
    public bool ExpostoEmVitrine { get; init; }

    /// <example>QNM 12, Conjunto C, Casa 5, Ceilândia</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    [StringLength(300, ErrorMessage = Comum.Mensagens.TamanhoMaximo)]
    public string EnderecoColeta { get; init; } = string.Empty;
}

public sealed record DirecionamentoRequest
{
    /// <summary>Organização escolhida entre os destinos sugeridos.</summary>
    /// <example>3fa85f64-5717-4562-b3fc-2c963f66afa6</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    public Guid? OrganizacaoId { get; init; }
}

public sealed record VinculoCampanhaRequest
{
    /// <example>3fa85f64-5717-4562-b3fc-2c963f66afa6</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    public Guid? CampanhaId { get; init; }
}

public sealed record AgendamentoRequest
{
    /// <summary>Data e horário da coleta, com fuso horário.</summary>
    /// <example>2026-12-01T14:00:00-03:00</example>
    [Required(ErrorMessage = Comum.Mensagens.Obrigatorio)]
    public DateTimeOffset? DataHoraColeta { get; init; }
}

public sealed record CancelamentoRequest
{
    /// <summary>Opcional para o doador, obrigatório para a organização (RN08).</summary>
    /// <example>Os alimentos foram danificados no armazenamento.</example>
    [StringLength(500, ErrorMessage = Comum.Mensagens.TamanhoMaximo)]
    public string? Motivo { get; init; }
}

public sealed record DoacaoResponse(
    Guid Id,
    Guid DoadorId,
    Guid? OrganizacaoId,
    Guid? CampanhaId,
    string Descricao,
    CategoriaAlimento Categoria,
    decimal Quantidade,
    UnidadeMedida Unidade,
    DateOnly DataValidade,
    bool Perecivel,
    DateTime? PreparadoEm,
    bool ExpostoEmVitrine,
    string EnderecoColeta,
    StatusDoacao Status,
    DateTime? DirecionadaEm,
    DateTime? PrazoRespostaAte,
    DateTime? ColetaAgendadaPara,
    DateTime? EntregueEm,
    string? MotivoRecusa,
    string? MotivoCancelamento,
    DateTime CriadoEm,
    DateTime AtualizadoEm);
