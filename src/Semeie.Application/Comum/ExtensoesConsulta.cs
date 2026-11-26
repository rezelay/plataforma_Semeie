using Semeie.Application.Interfaces;
using Semeie.Domain.Entidades;
using Semeie.Domain.Excecoes;

namespace Semeie.Application.Comum;

internal static class ExtensoesConsulta
{
    /// <summary>Aguarda a consulta e lança 404 quando o recurso não existe.</summary>
    public static async Task<T> OuNaoEncontrado<T>(this Task<T?> consulta, string mensagem) where T : class =>
        await consulta ?? throw new NaoEncontradoException(mensagem);

    /// <summary>Organização do usuário logado, em qualquer status. Sem organização: 403.</summary>
    public static async Task<Organizacao> ObterDoResponsavelOuNegarAsync(
        this IOrganizacaoRepositorio organizacoes, Guid usuarioId, CancellationToken ct) =>
        await organizacoes.ObterPorResponsavelAsync(usuarioId, ct)
            ?? throw new AcessoNegadoException("RN01: o usuário não possui organização cadastrada.");

    /// <summary>RN01: organização do usuário logado, exigindo que esteja verificada (CA07: 403).</summary>
    public static async Task<Organizacao> ObterVerificadaDoResponsavelAsync(
        this IOrganizacaoRepositorio organizacoes, Guid usuarioId, CancellationToken ct)
    {
        var organizacao = await organizacoes.ObterDoResponsavelOuNegarAsync(usuarioId, ct);
        organizacao.GarantirVerificada();
        return organizacao;
    }
}
