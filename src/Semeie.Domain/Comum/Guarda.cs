using Semeie.Domain.Excecoes;

namespace Semeie.Domain.Comum;

/// <summary>Validações reutilizadas pelas entidades. Lança <see cref="ValidacaoException"/> com o campo inválido.</summary>
internal static class Guarda
{
    public static string TextoObrigatorio(string? valor, string campo, int tamanhoMaximo)
    {
        if (string.IsNullOrWhiteSpace(valor))
            throw new ValidacaoException(campo, "O campo é obrigatório.");

        var texto = valor.Trim();
        if (texto.Length > tamanhoMaximo)
            throw new ValidacaoException(campo, $"O campo deve ter no máximo {tamanhoMaximo} caracteres.");

        return texto;
    }

    public static decimal Positivo(decimal valor, string campo, string regra)
    {
        if (valor <= 0)
            throw new ValidacaoException(campo, $"{regra}: o valor deve ser maior que zero.");

        return valor;
    }

    public static TEnum EnumValido<TEnum>(TEnum valor, string campo) where TEnum : struct, Enum
    {
        if (!Enum.IsDefined(valor))
            throw new ValidacaoException(campo, "Valor não reconhecido.");

        return valor;
    }
}
