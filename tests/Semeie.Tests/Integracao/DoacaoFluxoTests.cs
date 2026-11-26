using System.Net;
using Semeie.Application.Comum;
using Semeie.Application.Dtos;
using Semeie.Domain.Enums;
using Semeie.Tests.Suporte;

namespace Semeie.Tests.Integracao;

/// <summary>Critérios de aceitação CA08 a CA14.</summary>
public sealed class DoacaoFluxoTests(ApiFactory fabrica) : IClassFixture<ApiFactory>
{
    private readonly ClienteSemeie _api = new(fabrica);

    [Fact(DisplayName = "CA08: doação válida responde 201 com status Cadastrada")]
    public async Task Ca08_CadastroValido()
    {
        var doacao = await _api.CadastrarDoacaoAsync(await _api.CriarDoadorAsync());
        Assert.Equal(StatusDoacao.Cadastrada, doacao.Status);
    }

    [Theory(DisplayName = "CA09: validade vencida ou quantidade menor ou igual a zero responde 400 com o campo")]
    [InlineData(10, -1, "dataValidade")]
    [InlineData(0, 30, "quantidade")]
    [InlineData(-3, 30, "quantidade")]
    public async Task Ca09_DadosInvalidos(decimal quantidade, int diasDeValidade, string campo)
    {
        var doador = await _api.CriarDoadorAsync();
        var doacao = ClienteSemeie.NovaDoacao(quantidade: quantidade, diasDeValidade: diasDeValidade);

        var erro = await ClienteSemeie.LerErroAsync(
            await _api.PostAsync("/api/doacoes", doacao, doador.Token), HttpStatusCode.BadRequest);

        Assert.Equal("DADOS_INVALIDOS", erro.Codigo);
        Assert.Contains(erro.Erros!, e => e.Campo == campo);
    }

    [Fact(DisplayName = "CA10: destinos sugeridos são só verificados, da mesma cidade e que aceitam a categoria")]
    public async Task Ca10_DestinosSugeridos()
    {
        const string cidade = "Planaltina";
        var (_, compativel) = await _api.CriarOrganizacaoVerificadaAsync(cidade, CategoriaAlimento.Hortifruti);
        var (_, outraCidade) = await _api.CriarOrganizacaoVerificadaAsync("Gama", CategoriaAlimento.Hortifruti);
        var (_, outraCategoria) = await _api.CriarOrganizacaoVerificadaAsync(cidade, CategoriaAlimento.Carnes);
        var (_, pendente) = await _api.CriarOrganizacaoPendenteAsync(cidade, CategoriaAlimento.Hortifruti);
        var doador = await _api.CriarDoadorAsync(cidade);
        var doacao = await _api.CadastrarDoacaoAsync(doador, ClienteSemeie.NovaDoacao(CategoriaAlimento.Hortifruti));

        var sugeridas = await ClienteSemeie.LerAsync<ResultadoPaginado<OrganizacaoResponse>>(
            await _api.GetAsync($"/api/doacoes/{doacao.Id}/destinos-sugeridos", doador.Token));

        var ids = sugeridas.Itens.Select(o => o.Id).ToList();
        Assert.Contains(compativel.Id, ids);
        Assert.DoesNotContain(outraCidade.Id, ids);
        Assert.DoesNotContain(outraCategoria.Id, ids);
        Assert.DoesNotContain(pendente.Id, ids);
    }

    [Fact(DisplayName = "CA11: pular etapas responde 409 e mantém o status")]
    public async Task Ca11_PularEtapaResponde409()
    {
        var (organizacao, dadosOrganizacao) = await _api.CriarOrganizacaoVerificadaAsync();
        var doador = await _api.CriarDoadorAsync();
        var doacao = await _api.CadastrarDoacaoAsync(doador);
        await _api.EtapaAsync(doacao.Id, "direcionamento", doador, new { organizacaoId = dadosOrganizacao.Id });

        var erro = await ClienteSemeie.LerErroAsync(
            await _api.EtapaAsync(doacao.Id, "entrega", organizacao), HttpStatusCode.Conflict);
        var atual = await ClienteSemeie.LerAsync<DoacaoResponse>(await _api.GetAsync($"/api/doacoes/{doacao.Id}", doador.Token));

        Assert.Contains("RN07", erro.Mensagem);
        Assert.Equal(StatusDoacao.Cadastrada, atual.Status);
    }

    [Fact(DisplayName = "CA12: só a organização de destino confirma a entrega; outra recebe 403")]
    public async Task Ca12_SomenteDestinoConfirma()
    {
        var (destino, dadosDestino) = await _api.CriarOrganizacaoVerificadaAsync();
        var (outra, _) = await _api.CriarOrganizacaoVerificadaAsync();
        var doador = await _api.CriarDoadorAsync();
        var doacao = await _api.LevarAteColetadaAsync(doador, destino, dadosDestino.Id);

        Assert.Equal(HttpStatusCode.Forbidden, (await _api.EtapaAsync(doacao.Id, "entrega", outra)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await _api.EtapaAsync(doacao.Id, "entrega", doador)).StatusCode);

        var entregue = await ClienteSemeie.LerAsync<DoacaoResponse>(await _api.EtapaAsync(doacao.Id, "entrega", destino));
        Assert.Equal(StatusDoacao.Entregue, entregue.Status);
    }

    [Fact(DisplayName = "CA13: doador cancela antes da coleta; depois da coleta recebe 409")]
    public async Task Ca13_CancelamentoPeloDoador()
    {
        var (organizacao, dadosOrganizacao) = await _api.CriarOrganizacaoVerificadaAsync();
        var doador = await _api.CriarDoadorAsync();

        var antes = await _api.CadastrarDoacaoAsync(doador);
        var cancelada = await ClienteSemeie.LerAsync<DoacaoResponse>(await _api.EtapaAsync(antes.Id, "cancelamento", doador));
        Assert.Equal(StatusDoacao.Cancelada, cancelada.Status);

        var coletada = await _api.LevarAteColetadaAsync(doador, organizacao, dadosOrganizacao.Id);
        Assert.Equal(HttpStatusCode.Conflict, (await _api.EtapaAsync(coletada.Id, "cancelamento", doador)).StatusCode);
    }

    [Fact(DisplayName = "CA14: cada mudança de status gera uma notificação para o doador")]
    public async Task Ca14_NotificacoesPorStatus()
    {
        var (organizacao, dadosOrganizacao) = await _api.CriarOrganizacaoVerificadaAsync();
        var doador = await _api.CriarDoadorAsync();

        var coletada = await _api.LevarAteColetadaAsync(doador, organizacao, dadosOrganizacao.Id);
        var antes = await TotalNotificacoesAsync(doador);
        await _api.EtapaAsync(coletada.Id, "entrega", organizacao);
        var depois = await ClienteSemeie.LerAsync<ResultadoPaginado<NotificacaoResponse>>(
            await _api.GetAsync("/api/notificacoes", doador.Token));

        Assert.Equal(5, antes);
        Assert.Equal(antes + 1, depois.TotalItens);
        Assert.Contains("entregue", depois.Itens[0].Mensagem);
    }

    private async Task<int> TotalNotificacoesAsync(Ator ator) =>
        (await ClienteSemeie.LerAsync<ResultadoPaginado<NotificacaoResponse>>(
            await _api.GetAsync("/api/notificacoes", ator.Token))).TotalItens;
}
