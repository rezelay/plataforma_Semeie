namespace Semeie.Domain.Enums;

/// <summary>Etapas da doação (RN07). Cancelada é um estado final fora da sequência.</summary>
public enum StatusDoacao
{
    Cadastrada,
    Aceita,
    ColetaAgendada,
    Coletada,
    Entregue,
    Cancelada
}
