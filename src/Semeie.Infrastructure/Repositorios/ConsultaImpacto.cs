using Microsoft.EntityFrameworkCore;
using Semeie.Application.Dtos;
using Semeie.Application.Interfaces;
using Semeie.Domain.Enums;
using Semeie.Infrastructure.Persistencia;

namespace Semeie.Infrastructure.Repositorios;

/// <summary>RF26 e RN10: indicadores calculados somente com doações entregues.</summary>
internal sealed class ConsultaImpacto(SemeieDbContext contexto) : IConsultaImpacto
{
    public async Task<IndicadoresImpactoResponse> ObterAsync(CancellationToken ct = default)
    {
        var entregues = contexto.Doacoes.AsNoTracking().Where(d => d.Status == StatusDoacao.Entregue);

        var totais = await entregues
            .GroupBy(d => d.Unidade)
            .Select(g => new TotalPorUnidade(g.Key, g.Sum(d => d.Quantidade)))
            .ToListAsync(ct);

        var cidades = await entregues
            .Join(contexto.Organizacoes, d => d.OrganizacaoId, o => (Guid?)o.Id, (d, o) => o.Cidade.ToLower())
            .Distinct()
            .CountAsync(ct);

        return new IndicadoresImpactoResponse(
            DoacoesEntregues: await entregues.CountAsync(ct),
            QuantidadeDoada: totais.OrderBy(t => t.Unidade).ToList(),
            OrganizacoesVerificadas: await contexto.Organizacoes.CountAsync(o => o.Status == StatusOrganizacao.Verificada, ct),
            OrganizacoesAtendidas: await entregues.Select(d => d.OrganizacaoId).Distinct().CountAsync(ct),
            CidadesAlcancadas: cidades);
    }
}
