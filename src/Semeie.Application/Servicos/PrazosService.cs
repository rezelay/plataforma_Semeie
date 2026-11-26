using Semeie.Application.Interfaces;
using Semeie.Domain.Entidades;

namespace Semeie.Application.Servicos;

/// <summary>Aplica as regras que dependem da passagem do tempo. Executado periodicamente.</summary>
public sealed class PrazosService(
    IDoacaoRepositorio doacoes,
    ICampanhaRepositorio campanhas,
    Notificador notificador,
    IUnidadeDeTrabalho unidadeDeTrabalho,
    IRelogio relogio)
{
    /// <summary>RN06 e RN11. Retorna quantos registros foram alterados.</summary>
    public async Task<int> ProcessarAsync(CancellationToken ct)
    {
        var agora = relogio.Agora;
        var liberadas = await LiberarDoacoesSemRespostaAsync(agora, ct);
        var encerradas = await EncerrarCampanhasVencidasAsync(agora, ct);

        await unidadeDeTrabalho.SalvarAsync(ct);
        return liberadas + encerradas;
    }

    /// <summary>RN06: sem resposta em 24 horas, a doação volta a ficar disponível.</summary>
    private async Task<int> LiberarDoacoesSemRespostaAsync(DateTime agora, CancellationToken ct)
    {
        var candidatas = await doacoes.ListarDirecionadasAntesDeAsync(agora - Doacao.PrazoResposta, ct);
        var liberadas = candidatas.Where(d => d.LiberarSePrazoExpirado(agora)).ToList();
        foreach (var doacao in liberadas)
            notificador.AvisarDoador(doacao,
                "A organização não respondeu em 24 horas. Sua doação está disponível para outra organização.");

        return liberadas.Count;
    }

    /// <summary>RN11: campanhas com data de término vencida são encerradas.</summary>
    private async Task<int> EncerrarCampanhasVencidasAsync(DateTime agora, CancellationToken ct)
    {
        var vencidas = await campanhas.ListarAtivasVencidasAsync(DateOnly.FromDateTime(agora), ct);
        return vencidas.Count(c => c.EncerrarSeVencida(agora));
    }
}
