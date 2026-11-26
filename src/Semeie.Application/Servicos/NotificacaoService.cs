using Semeie.Application.Comum;
using Semeie.Application.Dtos;
using Semeie.Application.Interfaces;
using Semeie.Domain.Excecoes;

namespace Semeie.Application.Servicos;

/// <summary>RF20: consulta das notificações do usuário logado.</summary>
public sealed class NotificacaoService(INotificacaoRepositorio notificacoes, IUnidadeDeTrabalho unidadeDeTrabalho)
{
    public async Task<ResultadoPaginado<NotificacaoResponse>> ListarAsync(
        Guid usuarioId, ConsultaNotificacoes consulta, CancellationToken ct) =>
        (await notificacoes.ListarAsync(usuarioId, consulta.ApenasNaoLidas, consulta.ParaPaginacao(), ct))
            .Mapear(n => n.ParaResposta());

    public async Task MarcarComoLidaAsync(Guid usuarioId, Guid id, CancellationToken ct)
    {
        var notificacao = await notificacoes.ObterPorIdAsync(id, ct);
        if (notificacao is null || notificacao.UsuarioId != usuarioId)
            throw new NaoEncontradoException("Notificação não encontrada.");

        notificacao.MarcarComoLida();
        await unidadeDeTrabalho.SalvarAsync(ct);
    }
}
