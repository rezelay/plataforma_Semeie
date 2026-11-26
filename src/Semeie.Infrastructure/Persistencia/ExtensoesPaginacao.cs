using Microsoft.EntityFrameworkCore;
using Semeie.Application.Comum;

namespace Semeie.Infrastructure.Persistencia;

internal static class ExtensoesPaginacao
{
    /// <summary>RNF01: aplica Skip/Take e conta o total. A consulta já deve estar ordenada.</summary>
    public static async Task<ResultadoPaginado<T>> PaginarAsync<T>(
        this IQueryable<T> consulta, Paginacao paginacao, CancellationToken ct)
    {
        var total = await consulta.CountAsync(ct);
        var itens = await consulta.Skip(paginacao.ItensIgnorados).Take(paginacao.TamanhoPagina).ToListAsync(ct);
        return new ResultadoPaginado<T>(itens, paginacao.Pagina, paginacao.TamanhoPagina, total);
    }
}
