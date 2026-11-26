using Semeie.Application.Comum;
using Semeie.Domain.Enums;

namespace Semeie.Application.Dtos;

/// <summary>Parâmetros de paginação aceitos por todas as listagens (RNF01).</summary>
public class ConsultaPaginada
{
    /// <summary>Página desejada, a partir de 1.</summary>
    /// <example>1</example>
    public int? Pagina { get; init; }

    /// <summary>Itens por página, de 1 a 50. Padrão: 10.</summary>
    /// <example>10</example>
    public int? TamanhoPagina { get; init; }

    public Paginacao ParaPaginacao() => new(Pagina, TamanhoPagina);
}

public sealed class ConsultaUsuarios : ConsultaPaginada
{
    public PerfilUsuario? Perfil { get; init; }
    public bool? Ativo { get; init; }
}

public sealed class ConsultaOrganizacoes : ConsultaPaginada
{
    /// <example>Brasília</example>
    public string? Cidade { get; init; }

    /// <example>Graos</example>
    public CategoriaAlimento? Categoria { get; init; }
}

public sealed class ConsultaOrganizacoesAdmin : ConsultaPaginada
{
    /// <example>Pendente</example>
    public StatusOrganizacao? Status { get; init; }

    public string? Cidade { get; init; }
}

public sealed class ConsultaDoacoes : ConsultaPaginada
{
    public StatusDoacao? Status { get; init; }
}

public sealed class ConsultaCampanhas : ConsultaPaginada
{
    /// <example>CestaBasica</example>
    public CategoriaAlimento? Categoria { get; init; }

    /// <example>Brasília</example>
    public string? Cidade { get; init; }
}

public sealed class ConsultaCampanhasPorStatus : ConsultaPaginada
{
    public StatusCampanha? Status { get; init; }
}

public sealed class ConsultaNotificacoes : ConsultaPaginada
{
    /// <example>false</example>
    public bool ApenasNaoLidas { get; init; }
}
