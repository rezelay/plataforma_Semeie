using Semeie.Domain.Excecoes;

namespace Semeie.Application.Comum;

/// <summary>Regra mínima de força da senha.</summary>
public static class PoliticaSenha
{
    public const int TamanhoMinimo = 8;

    public static void Validar(string? senha, string campo)
    {
        if (senha is null || senha.Length < TamanhoMinimo || !senha.Any(char.IsLetter) || !senha.Any(char.IsDigit))
            throw new ValidacaoException(campo, $"A senha deve ter ao menos {TamanhoMinimo} caracteres, com letras e números.");
    }
}
