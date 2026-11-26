namespace Semeie.Application.Comum;

/// <summary>RNF01: página solicitada, com no máximo 50 itens.</summary>
public sealed record Paginacao
{
    public const int TamanhoMaximo = 50;
    public const int TamanhoPadrao = 10;

    public Paginacao(int? pagina = null, int? tamanhoPagina = null)
    {
        Pagina = Math.Max(1, pagina ?? 1);
        TamanhoPagina = Math.Clamp(tamanhoPagina ?? TamanhoPadrao, 1, TamanhoMaximo);
    }

    public int Pagina { get; }
    public int TamanhoPagina { get; }
    public int ItensIgnorados => (Pagina - 1) * TamanhoPagina;
}
