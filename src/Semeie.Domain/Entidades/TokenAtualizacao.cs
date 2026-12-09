using Semeie.Domain.Comum;

namespace Semeie.Domain.Entidades;

/// <summary>
/// Token de atualização (refresh token) de uma sessão. O valor em si só existe no cookie HttpOnly do
/// navegador: o banco guarda apenas o hash, e o token pode ser revogado a qualquer momento (logout,
/// desativação da conta).
/// </summary>
public sealed class TokenAtualizacao : Entidade
{
    public Guid UsuarioId { get; private set; }
    public string Hash { get; private set; } = null!;
    public DateTime ExpiraEm { get; private set; }
    public DateTime? RevogadoEm { get; private set; }

    private TokenAtualizacao() { }

    public static TokenAtualizacao Criar(Guid usuarioId, string hash, DateTime expiraEm, DateTime agora) => new()
    {
        UsuarioId = usuarioId,
        Hash = hash,
        ExpiraEm = expiraEm,
        CriadoEm = agora
    };

    public bool EstaAtivo(DateTime agora) => RevogadoEm is null && agora < ExpiraEm;

    public void Revogar(DateTime agora) => RevogadoEm ??= agora;
}
