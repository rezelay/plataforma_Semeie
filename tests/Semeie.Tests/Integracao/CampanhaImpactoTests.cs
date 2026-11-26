using System.Net;
using Semeie.Application.Comum;
using Semeie.Application.Dtos;
using Semeie.Domain.Enums;
using Semeie.Tests.Suporte;

namespace Semeie.Tests.Integracao;

/// <summary>Critérios de aceitação CA15 a CA18.</summary>
public sealed class CampanhaImpactoTests(ApiFactory fabrica) : IClassFixture<ApiFactory>
{
    private readonly ClienteSemeie _api = new(fabrica);

    private async Task<CampanhaResponse> CriarCampanhaAsync(Ator organizacao, decimal meta, string cidade = "Brasília") =>
        await ClienteSemeie.LerAsync<CampanhaResponse>(await _api.PostAsync("/api/campanhas", new CampanhaRequest
        {
            Titulo = "Cestas", Descricao = "Campanha de teste", Categoria = CategoriaAlimento.CestaBasica, Meta = meta,
            Unidade = UnidadeMedida.Cestas, Cidade = cidade, DataTermino = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(10)
        }, organizacao.Token), HttpStatusCode.Created);

    private static DoacaoRequest Cestas(decimal quantidade) =>
        ClienteSemeie.NovaDoacao(CategoriaAlimento.CestaBasica, quantidade, UnidadeMedida.Cestas);

    private async Task<DoacaoResponse> DoarParaCampanhaAsync(Ator doador, Ator organizacao, Guid campanhaId, decimal quantidade)
    {
        var doacao = await _api.CadastrarDoacaoAsync(doador, Cestas(quantidade));
        await ClienteSemeie.LerAsync<DoacaoResponse>(await _api.EtapaAsync(doacao.Id, "vinculo-campanha", doador, new { campanhaId }));
        await _api.EtapaAsync(doacao.Id, "aceite", organizacao);
        await _api.EtapaAsync(doacao.Id, "agendamento", organizacao, new { dataHoraColeta = DateTimeOffset.UtcNow.AddDays(1) });
        return await ClienteSemeie.LerAsync<DoacaoResponse>(await _api.EtapaAsync(doacao.Id, "coleta", organizacao));
    }

    private async Task<CampanhaResponse> ObterCampanhaAsync(Guid id) =>
        await ClienteSemeie.LerAsync<CampanhaResponse>(await _api.GetAsync($"/api/campanhas/{id}"));

    [Fact(DisplayName = "CA15: o progresso da campanha só aumenta quando a doação é entregue")]
    public async Task Ca15_ProgressoSoComEntrega()
    {
        var (organizacao, _) = await _api.CriarOrganizacaoVerificadaAsync();
        var campanha = await CriarCampanhaAsync(organizacao, meta: 100);
        var coletada = await DoarParaCampanhaAsync(await _api.CriarDoadorAsync(), organizacao, campanha.Id, 30);

        Assert.Equal(0, (await ObterCampanhaAsync(campanha.Id)).QuantidadeArrecadada);

        await _api.EtapaAsync(coletada.Id, "entrega", organizacao);
        var atualizada = await ObterCampanhaAsync(campanha.Id);
        Assert.Equal(30, atualizada.QuantidadeArrecadada);
        Assert.Equal(30, atualizada.PercentualAtingido);
    }

    [Fact(DisplayName = "CA16: ao atingir 100% a campanha é encerrada e recusa nova doação com 409")]
    public async Task Ca16_CampanhaEncerradaRecusaDoacao()
    {
        var (organizacao, _) = await _api.CriarOrganizacaoVerificadaAsync();
        var doador = await _api.CriarDoadorAsync();
        var campanha = await CriarCampanhaAsync(organizacao, meta: 5);
        var coletada = await DoarParaCampanhaAsync(doador, organizacao, campanha.Id, 5);
        await _api.EtapaAsync(coletada.Id, "entrega", organizacao);

        Assert.Equal(StatusCampanha.Encerrada, (await ObterCampanhaAsync(campanha.Id)).Status);

        var nova = await _api.CadastrarDoacaoAsync(doador, Cestas(1));
        var erro = await ClienteSemeie.LerErroAsync(
            await _api.EtapaAsync(nova.Id, "vinculo-campanha", doador, new { campanhaId = campanha.Id }), HttpStatusCode.Conflict);
        Assert.Contains("RN11", erro.Mensagem);
    }

    [Fact(DisplayName = "CA17: a listagem pública traz só campanhas ativas e respeita os filtros")]
    public async Task Ca17_ListagemComFiltros()
    {
        var (organizacao, _) = await _api.CriarOrganizacaoVerificadaAsync();
        var ativa = await CriarCampanhaAsync(organizacao, 50, cidade: "Sobradinho");
        var encerrada = await CriarCampanhaAsync(organizacao, 50, cidade: "Sobradinho");
        await _api.PostAsync($"/api/campanhas/{encerrada.Id}/encerramento", token: organizacao.Token);
        var outraCidade = await CriarCampanhaAsync(organizacao, 50, cidade: "Gama");

        var lista = await ClienteSemeie.LerAsync<ResultadoPaginado<CampanhaResponse>>(
            await _api.GetAsync("/api/campanhas?cidade=sobradinho&categoria=CestaBasica"));

        var ids = lista.Itens.Select(c => c.Id).ToList();
        Assert.Contains(ativa.Id, ids);
        Assert.DoesNotContain(encerrada.Id, ids);
        Assert.DoesNotContain(outraCidade.Id, ids);
        Assert.Equal(HttpStatusCode.OK, (await _api.GetAsync("/api/campanhas?categoria=Graos")).StatusCode);
    }

    [Fact(DisplayName = "CA18: indicadores são públicos e iguais à soma das doações entregues")]
    public async Task Ca18_ImpactoIgualAoBanco()
    {
        var (organizacao, dadosOrganizacao) = await _api.CriarOrganizacaoVerificadaAsync("Ceilândia");
        var doador = await _api.CriarDoadorAsync("Ceilândia");
        var coletada = await _api.LevarAteColetadaAsync(doador, organizacao, dadosOrganizacao.Id, ClienteSemeie.NovaDoacao(quantidade: 12));
        await _api.EtapaAsync(coletada.Id, "entrega", organizacao);
        await _api.CadastrarDoacaoAsync(doador, ClienteSemeie.NovaDoacao(quantidade: 99));

        var impacto = await ClienteSemeie.LerAsync<IndicadoresImpactoResponse>(await _api.GetAsync("/api/impacto"));

        var esperadoKg = fabrica.ConsultarBanco(db => db.Doacoes
            .Where(d => d.Status == StatusDoacao.Entregue && d.Unidade == UnidadeMedida.Kg)
            .Sum(d => d.Quantidade));
        var entregues = fabrica.ConsultarBanco(db => db.Doacoes.Count(d => d.Status == StatusDoacao.Entregue));

        Assert.Equal(esperadoKg, impacto.QuantidadeDoada.Single(t => t.Unidade == UnidadeMedida.Kg).Quantidade);
        Assert.Equal(entregues, impacto.DoacoesEntregues);
        Assert.True(impacto.CidadesAlcancadas >= 1);
    }
}
