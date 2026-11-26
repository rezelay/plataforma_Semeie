namespace Semeie.Tests.Suporte;

/// <summary>Gera CPF e CNPJ válidos e únicos para os testes.</summary>
public static class GeradorDocumentos
{
    private static int _sequencia = 100_000;

    public static string Cpf()
    {
        var baseNumeros = (Interlocked.Increment(ref _sequencia) * 7L % 1_000_000_000).ToString("D9").Select(c => c - '0').ToList();
        baseNumeros.Add(Digito(baseNumeros, [10, 9, 8, 7, 6, 5, 4, 3, 2]));
        baseNumeros.Add(Digito(baseNumeros, [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]));
        return string.Concat(baseNumeros);
    }

    public static string Cnpj()
    {
        var raiz = (Interlocked.Increment(ref _sequencia) * 13L % 100_000_000).ToString("D8");
        var numeros = (raiz + "0001").Select(c => c - '0').ToList();
        numeros.Add(Digito(numeros, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]));
        numeros.Add(Digito(numeros, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]));
        return string.Concat(numeros);
    }

    private static int Digito(List<int> numeros, int[] pesos)
    {
        var resto = pesos.Select((peso, i) => numeros[i] * peso).Sum() % 11;
        return resto < 2 ? 0 : 11 - resto;
    }
}
