using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Options;

namespace Semeie.Infrastructure.Seguranca;

/// <summary>Configuração da proteção de dados pessoais, lida da variável Lgpd__ChaveCriptografia (RNF06).</summary>
public sealed class OpcoesLgpd
{
    public const string Secao = "Lgpd";

    /// <summary>Segredo com no mínimo 32 caracteres aleatórios. Se for perdido, CPF/CNPJ já gravados não podem ser lidos.</summary>
    public const int TamanhoMinimoChave = 32;

    public string ChaveCriptografia { get; init; } = string.Empty;
}

/// <summary>LGPD: criptografia de CPF/CNPJ em repouso e hash para buscas de unicidade (RN12).</summary>
public interface IProtetorDados
{
    /// <summary>Criptografa o valor (AES-256-GCM, nonce aleatório: o mesmo texto gera sempre um resultado diferente).</summary>
    string Proteger(string valor);

    /// <summary>Descriptografa um valor gerado por <see cref="Proteger"/>.</summary>
    string Revelar(string armazenado);

    /// <summary>Hash determinístico (HMAC-SHA256 com chave própria) para comparar documentos sem descriptografar. Vazio vira null.</summary>
    string? Hash(string? valor);
}

internal sealed class ProtetorDadosAesGcm : IProtetorDados
{
    private const int TamanhoNonce = 12;
    private const int TamanhoTag = 16;

    private readonly byte[] _chaveCriptografia;
    private readonly byte[] _chaveHash;

    public ProtetorDadosAesGcm(IOptions<OpcoesLgpd> opcoes)
    {
        var segredo = opcoes.Value.ChaveCriptografia;
        if (segredo.Length < OpcoesLgpd.TamanhoMinimoChave)
            throw new InvalidOperationException(
                $"Defina a variável Lgpd__ChaveCriptografia com pelo menos {OpcoesLgpd.TamanhoMinimoChave} caracteres.");

        // Duas chaves independentes derivadas do mesmo segredo: uma para cifrar e outra para o hash.
        var bruto = Encoding.UTF8.GetBytes(segredo);
        _chaveCriptografia = HMACSHA256.HashData(bruto, Encoding.UTF8.GetBytes("semeie:criptografia"));
        _chaveHash = HMACSHA256.HashData(bruto, Encoding.UTF8.GetBytes("semeie:hash"));
    }

    public string Proteger(string valor)
    {
        var texto = Encoding.UTF8.GetBytes(valor);
        var nonce = RandomNumberGenerator.GetBytes(TamanhoNonce);
        var cifrado = new byte[texto.Length];
        var tag = new byte[TamanhoTag];

        using var aes = new AesGcm(_chaveCriptografia, TamanhoTag);
        aes.Encrypt(nonce, texto, cifrado, tag);

        var saida = new byte[TamanhoNonce + TamanhoTag + cifrado.Length];
        Buffer.BlockCopy(nonce, 0, saida, 0, TamanhoNonce);
        Buffer.BlockCopy(tag, 0, saida, TamanhoNonce, TamanhoTag);
        Buffer.BlockCopy(cifrado, 0, saida, TamanhoNonce + TamanhoTag, cifrado.Length);
        return Convert.ToBase64String(saida);
    }

    public string Revelar(string armazenado)
    {
        // Registros gravados antes da criptografia (só dígitos). São protegidos na inicialização da API.
        if (EhTextoLegado(armazenado))
            return armazenado;

        var entrada = Convert.FromBase64String(armazenado);
        var nonce = entrada.AsSpan(0, TamanhoNonce);
        var tag = entrada.AsSpan(TamanhoNonce, TamanhoTag);
        var cifrado = entrada.AsSpan(TamanhoNonce + TamanhoTag);
        var texto = new byte[cifrado.Length];

        using var aes = new AesGcm(_chaveCriptografia, TamanhoTag);
        aes.Decrypt(nonce, cifrado, tag, texto);
        return Encoding.UTF8.GetString(texto);
    }

    public string? Hash(string? valor) =>
        string.IsNullOrEmpty(valor)
            ? null
            : Convert.ToHexString(HMACSHA256.HashData(_chaveHash, Encoding.UTF8.GetBytes(valor)));

    private static bool EhTextoLegado(string valor) =>
        valor.Length is > 0 and <= 14 && valor.All(char.IsAsciiDigit);
}
