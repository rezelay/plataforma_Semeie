namespace Semeie.Domain.Comum;

internal static class Datas
{
    public static DateOnly Dia(DateTime momento) => DateOnly.FromDateTime(momento);

    /// <summary>Último instante (UTC) do dia informado. Uma validade vale até o fim do dia.</summary>
    public static DateTime FimDoDia(DateOnly dia) => dia.ToDateTime(TimeOnly.MaxValue, DateTimeKind.Utc);
}
