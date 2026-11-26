using Semeie.Application.Interfaces;
using Semeie.Domain.Entidades;

namespace Semeie.Application.Servicos;

/// <summary>RF20: registra notificações para os usuários. A gravação ocorre junto com a operação que as gerou.</summary>
public sealed class Notificador(INotificacaoRepositorio notificacoes, IRelogio relogio)
{
    public void Avisar(Guid usuarioId, string mensagem, Guid? doacaoId = null) =>
        notificacoes.Adicionar(Notificacao.Criar(usuarioId, doacaoId, mensagem, relogio.Agora));

    public void AvisarDoador(Doacao doacao, string mensagem) => Avisar(doacao.DoadorId, mensagem, doacao.Id);
}
