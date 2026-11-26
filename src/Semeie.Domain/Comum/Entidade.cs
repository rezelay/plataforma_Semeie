namespace Semeie.Domain.Comum;

/// <summary>Base das entidades: identidade e data de criação.</summary>
public abstract class Entidade
{
    public Guid Id { get; protected set; } = Guid.NewGuid();

    public DateTime CriadoEm { get; protected set; }
}
