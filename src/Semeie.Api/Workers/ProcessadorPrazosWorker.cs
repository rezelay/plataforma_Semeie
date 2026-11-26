using Microsoft.Extensions.Options;
using Semeie.Application.Servicos;

namespace Semeie.Api.Workers;

public sealed class OpcoesPrazos
{
    public const string Secao = "Prazos";

    public bool Habilitado { get; init; } = true;
    public int IntervaloMinutos { get; init; } = 5;
}

/// <summary>
/// Executa periodicamente as regras que dependem do tempo: RN06 (24 horas sem resposta)
/// e RN11 (campanha vencida). As mesmas regras também são checadas no domínio a cada operação.
/// </summary>
public sealed class ProcessadorPrazosWorker(
    IServiceScopeFactory escopos,
    IOptions<OpcoesPrazos> opcoes,
    ILogger<ProcessadorPrazosWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        if (!opcoes.Value.Habilitado)
            return;

        using var temporizador = new PeriodicTimer(TimeSpan.FromMinutes(Math.Max(1, opcoes.Value.IntervaloMinutos)));
        do
        {
            await ProcessarAsync(stoppingToken);
        }
        while (await temporizador.WaitForNextTickAsync(stoppingToken));
    }

    private async Task ProcessarAsync(CancellationToken ct)
    {
        try
        {
            await using var escopo = escopos.CreateAsyncScope();
            var alterados = await escopo.ServiceProvider.GetRequiredService<PrazosService>().ProcessarAsync(ct);
            if (alterados > 0)
                logger.LogInformation("Prazos processados: {Quantidade} registro(s) atualizado(s).", alterados);
        }
        catch (Exception excecao) when (excecao is not OperationCanceledException)
        {
            logger.LogError(excecao, "Falha ao processar prazos. Nova tentativa no próximo ciclo.");
        }
    }
}
