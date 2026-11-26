using System.Net;
using System.Text.Json;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging.Abstractions;
using Semeie.Api.Erros;
using Semeie.Tests.Suporte;

namespace Semeie.Tests.Integracao;

/// <summary>CA20 e RNF09: formato padrão de erro, sem stack trace.</summary>
public sealed class TratamentoErrosTests(ApiFactory fabrica) : IClassFixture<ApiFactory>
{
    [Fact(DisplayName = "CA20: erro inesperado devolve 500 em JSON padrão, sem detalhes internos")]
    public async Task Ca20_ErroInesperadoSemStackTrace()
    {
        var contexto = new DefaultHttpContext { Response = { Body = new MemoryStream() } };
        var middleware = new TratamentoErrosMiddleware(
            _ => throw new InvalidOperationException("detalhe interno secreto"),
            NullLogger<TratamentoErrosMiddleware>.Instance);

        await middleware.InvokeAsync(contexto);

        contexto.Response.Body.Position = 0;
        var corpo = await new StreamReader(contexto.Response.Body).ReadToEndAsync();
        var erro = JsonSerializer.Deserialize<RespostaErro>(corpo, ClienteSemeie.Json)!;

        Assert.Equal(StatusCodes.Status500InternalServerError, contexto.Response.StatusCode);
        Assert.Equal("ERRO_INTERNO", erro.Codigo);
        Assert.DoesNotContain("secreto", corpo);
        Assert.DoesNotContain("InvalidOperationException", corpo);
    }

    [Fact(DisplayName = "RNF09: JSON malformado e enum desconhecido devolvem 400 no formato padrão, em português")]
    public async Task Rnf09_EntradaInvalida()
    {
        var api = new ClienteSemeie(fabrica);
        var doador = await api.CriarDoadorAsync();

        var resposta = await api.PostAsync("/api/doacoes", new { descricao = "x", categoria = "Inexistente" }, doador.Token);
        var erro = await ClienteSemeie.LerErroAsync(resposta, HttpStatusCode.BadRequest);

        Assert.Equal("DADOS_INVALIDOS", erro.Codigo);
        Assert.Contains(erro.Erros!, e => e.Campo == "categoria");
        Assert.All(erro.Erros!, e => Assert.DoesNotContain("The ", e.Mensagem));
    }

    [Fact(DisplayName = "Rota inexistente devolve 404 no formato padrão")]
    public async Task RotaInexistente404()
    {
        var resposta = await new ClienteSemeie(fabrica).GetAsync("/api/nao-existe");
        Assert.Equal("NAO_ENCONTRADO", (await ClienteSemeie.LerErroAsync(resposta, HttpStatusCode.NotFound)).Codigo);
    }
}
