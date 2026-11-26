namespace Semeie.Application.Comum;

/// <summary>Página de resultados de uma listagem.</summary>
public sealed record ResultadoPaginado<T>(IReadOnlyList<T> Itens, int Pagina, int TamanhoPagina, int TotalItens)
{
    /// <example>1</example>
    public int TotalPaginas => (int)Math.Ceiling(TotalItens / (double)TamanhoPagina);

    public ResultadoPaginado<TDestino> Mapear<TDestino>(Func<T, TDestino> conversao) =>
        new(Itens.Select(conversao).ToList(), Pagina, TamanhoPagina, TotalItens);
}
