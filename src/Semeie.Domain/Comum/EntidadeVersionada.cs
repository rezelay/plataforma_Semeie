namespace Semeie.Domain.Comum;

/// <summary>
/// Entidade com controle de concorrência otimista: a coluna Versao é conferida em todo UPDATE e
/// incrementada pelo DbContext a cada alteração. Se duas requisições alterarem o mesmo registro ao
/// mesmo tempo, a segunda falha (DbUpdateConcurrencyException, HTTP 409) em vez de sobrescrever a primeira.
/// </summary>
public abstract class EntidadeVersionada : Entidade
{
    public int Versao { get; private set; }
}
