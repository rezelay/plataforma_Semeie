using System.Net;
using Semeie.Application.Comum;
using Semeie.Application.Dtos;
using Semeie.Domain.Enums;
using Semeie.Tests.Suporte;

namespace Semeie.Tests.Integracao;

/// <summary>Critérios de aceitação CA05 a CA07.</summary>
public sealed class OrganizacaoTests(ApiFactory fabrica) : IClassFixture<ApiFactory>
{
    private readonly ClienteSemeie _api = new(fabrica);

    [Fact(DisplayName = "CA05: organização nova fica Pendente e não aparece entre as verificadas")]
    public async Task Ca05_NovaOrganizacaoPendente()
    {
        var (responsavel, organizacao) = await _api.CriarOrganizacaoPendenteAsync(cidade: "Cidade Pendente");

        var verificadas = await ClienteSemeie.LerAsync<ResultadoPaginado<OrganizacaoResponse>>(
            await _api.GetAsync("/api/organizacoes?cidade=Cidade Pendente", responsavel.Token));

        Assert.Equal(StatusOrganizacao.Pendente, organizacao.Status);
        Assert.DoesNotContain(verificadas.Itens, o => o.Id == organizacao.Id);
    }

    [Fact(DisplayName = "CA06: somente o administrador aprova ou reprova organizações")]
    public async Task Ca06_SomenteAdministradorAprova()
    {
        var (responsavel, organizacao) = await _api.CriarOrganizacaoPendenteAsync();
        var doador = await _api.CriarDoadorAsync();
        var rota = $"/api/admin/organizacoes/{organizacao.Id}/aprovacao";

        Assert.Equal(HttpStatusCode.Forbidden, (await _api.PostAsync(rota, token: doador.Token)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await _api.PostAsync(rota, token: responsavel.Token)).StatusCode);

        var admin = await _api.AdminAsync();
        var aprovada = await ClienteSemeie.LerAsync<OrganizacaoResponse>(await _api.PostAsync(rota, token: admin.Token));
        Assert.Equal(StatusOrganizacao.Verificada, aprovada.Status);
    }

    [Fact(DisplayName = "CA07: organização não verificada não aceita doação nem cria campanha (403)")]
    public async Task Ca07_NaoVerificadaRecebe403()
    {
        var (responsavel, _) = await _api.CriarOrganizacaoPendenteAsync();
        var doador = await _api.CriarDoadorAsync();
        var doacao = await _api.CadastrarDoacaoAsync(doador);
        var campanha = new CampanhaRequest
        {
            Titulo = "Campanha", Descricao = "Teste", Categoria = CategoriaAlimento.Graos, Meta = 10,
            Unidade = UnidadeMedida.Kg, Cidade = "Brasília", DataTermino = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(5)
        };

        var aceite = await _api.EtapaAsync(doacao.Id, "aceite", responsavel);
        var criacao = await _api.PostAsync("/api/campanhas", campanha, responsavel.Token);

        Assert.Equal(HttpStatusCode.Forbidden, aceite.StatusCode);
        Assert.Contains("RN01", (await ClienteSemeie.LerErroAsync(criacao, HttpStatusCode.Forbidden)).Mensagem);
    }
}
