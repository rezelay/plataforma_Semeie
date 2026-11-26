using Microsoft.AspNetCore.Diagnostics;
using Microsoft.EntityFrameworkCore;
using Semeie.Application.Excecoes;
using Semeie.Domain.Excecoes;

namespace Semeie.Api.Erros;

/// <summary>
/// RNF12: ponto central de tratamento de exceções. Converte cada exceção no código HTTP correto
/// e nunca devolve o stack trace (RNF09).
/// </summary>
public sealed class TratamentoErrosMiddleware(RequestDelegate proximo, ILogger<TratamentoErrosMiddleware> logger)
{
    public async Task InvokeAsync(HttpContext contexto)
    {
        try
        {
            await proximo(contexto);
        }
        catch (Exception excecao) when (!contexto.Response.HasStarted)
        {
            var resposta = Converter(excecao);
            if (resposta.Status >= 500)
                logger.LogError(excecao, "Erro inesperado em {Metodo} {Rota}", contexto.Request.Method, contexto.Request.Path);

            await EscreverAsync(contexto, resposta);
        }
    }

    /// <summary>Usado pelo UseStatusCodePages para dar corpo JSON às respostas de erro vazias (ex.: 401 e 403).</summary>
    public static Task EscreverRespostaVaziaAsync(StatusCodeContext contexto) =>
        EscreverAsync(contexto.HttpContext, RespostaErro.ParaStatus(contexto.HttpContext.Response.StatusCode));

    private static RespostaErro Converter(Exception excecao) => excecao switch
    {
        ValidacaoException e => new RespostaErro(StatusCodes.Status400BadRequest, "DADOS_INVALIDOS", e.Message,
            [new ErroCampo(e.Campo, e.Message)]),
        NaoAutenticadoException e => RespostaErro.ParaStatus(StatusCodes.Status401Unauthorized, e.Message),
        AcessoNegadoException e => RespostaErro.ParaStatus(StatusCodes.Status403Forbidden, e.Message),
        NaoEncontradoException e => RespostaErro.ParaStatus(StatusCodes.Status404NotFound, e.Message),
        ConflitoException e => RespostaErro.ParaStatus(StatusCodes.Status409Conflict, e.Message),
        DbUpdateConcurrencyException => RespostaErro.ParaStatus(StatusCodes.Status409Conflict,
            "O registro foi alterado por outra requisição. Tente novamente."),
        DbUpdateException => RespostaErro.ParaStatus(StatusCodes.Status409Conflict,
            "Os dados conflitam com um registro existente."),
        BadHttpRequestException => RespostaErro.ParaStatus(StatusCodes.Status400BadRequest),
        _ => RespostaErro.ParaStatus(StatusCodes.Status500InternalServerError)
    };

    private static Task EscreverAsync(HttpContext contexto, RespostaErro resposta)
    {
        contexto.Response.StatusCode = resposta.Status;
        return contexto.Response.WriteAsJsonAsync(resposta);
    }
}
