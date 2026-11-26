using Semeie.Domain.Comum;

namespace Semeie.Domain.Entidades;

/// <summary>RF20: aviso registrado para um usuário, em geral sobre a mudança de status de uma doação.</summary>
public sealed class Notificacao : Entidade
{
    public Guid UsuarioId { get; private set; }
    public Guid? DoacaoId { get; private set; }
    public string Mensagem { get; private set; } = null!;
    public bool Lida { get; private set; }

    private Notificacao() { }

    public static Notificacao Criar(Guid usuarioId, Guid? doacaoId, string mensagem, DateTime agora) => new()
    {
        UsuarioId = usuarioId,
        DoacaoId = doacaoId,
        Mensagem = Guarda.TextoObrigatorio(mensagem, "mensagem", 500),
        CriadoEm = agora
    };

    public void MarcarComoLida() => Lida = true;
}
