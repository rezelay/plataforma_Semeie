namespace Semeie.Domain.Comum;

/// <summary>Normaliza e valida CPF e CNPJ pelos dígitos verificadores.</summary>
public static class DocumentoFiscal
{
    private static readonly int[] PesosCpf1 = [10, 9, 8, 7, 6, 5, 4, 3, 2];
    private static readonly int[] PesosCpf2 = [11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
    private static readonly int[] PesosCnpj1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    private static readonly int[] PesosCnpj2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

    public static string Normalizar(string? documento) =>
        new((documento ?? string.Empty).Where(char.IsDigit).ToArray());

    public static bool CpfValido(string? documento)
    {
        var digitos = Normalizar(documento);
        return digitos.Length == 11 && DigitosConferem(digitos, PesosCpf1, PesosCpf2);
    }

    public static bool CnpjValido(string? documento)
    {
        var digitos = Normalizar(documento);
        return digitos.Length == 14 && DigitosConferem(digitos, PesosCnpj1, PesosCnpj2);
    }

    private static bool DigitosConferem(string digitos, int[] pesos1, int[] pesos2)
    {
        if (digitos.Distinct().Count() == 1)
            return false;

        var numeros = digitos.Select(c => c - '0').ToArray();
        return numeros[pesos1.Length] == CalcularDigito(numeros, pesos1)
            && numeros[pesos2.Length] == CalcularDigito(numeros, pesos2);
    }

    private static int CalcularDigito(int[] numeros, int[] pesos)
    {
        var resto = pesos.Select((peso, i) => numeros[i] * peso).Sum() % 11;
        return resto < 2 ? 0 : 11 - resto;
    }
}
