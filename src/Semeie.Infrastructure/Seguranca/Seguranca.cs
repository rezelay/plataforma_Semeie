using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using Semeie.Application.Interfaces;
using Semeie.Domain.Entidades;

namespace Semeie.Infrastructure.Seguranca;

/// <summary>Configuração do JWT, lida das variáveis de ambiente Jwt__* (RNF06).</summary>
public sealed class OpcoesJwt
{
    public const string Secao = "Jwt";

    /// <summary>RNF04: o token expira em no máximo 2 horas.</summary>
    public const int ExpiracaoMaximaMinutos = 120;

    /// <summary>Vida padrão do token de acesso. Curto de propósito: depois de uma revogação, ele é o tempo máximo de "atraso".</summary>
    public const int ExpiracaoPadraoMinutos = 15;

    /// <summary>Nomes curtos das claims gravadas no token.</summary>
    public const string ClaimId = "sub";
    public const string ClaimNome = "name";
    public const string ClaimPerfil = "role";

    /// <summary>Chave HMAC-SHA256: no mínimo 32 caracteres.</summary>
    public const int TamanhoMinimoChave = 32;

    public string Chave { get; init; } = string.Empty;
    public string Emissor { get; init; } = "Semeie";
    public string Audiencia { get; init; } = "Semeie";
    public int ExpiracaoMinutos { get; init; } = ExpiracaoPadraoMinutos;

    /// <summary>Vida do token de atualização (cookie HttpOnly), em dias. Pode ser revogado antes disso.</summary>
    public int AtualizacaoDias { get; init; } = 7;

    /// <summary>
    /// SameSite do cookie de atualização: Lax (padrão) vale quando front-end e API estão no mesmo site
    /// (ex.: localhost, ou subdomínios do mesmo domínio). Em sites diferentes use None (exige HTTPS).
    /// </summary>
    public string CookieSameSite { get; init; } = "Lax";

    public TimeSpan Validade => TimeSpan.FromMinutes(Math.Clamp(ExpiracaoMinutos, 1, ExpiracaoMaximaMinutos));

    public SymmetricSecurityKey ChaveAssinatura() => new(Encoding.UTF8.GetBytes(Chave));
}

/// <summary>RNF02: hash com salt usando BCrypt.</summary>
internal sealed class HashSenhaBCrypt : IHashSenha
{
    private const int FatorTrabalho = 11;

    public string Gerar(string senha) => BCrypt.Net.BCrypt.HashPassword(senha, FatorTrabalho);

    public bool Verificar(string senha, string hash) => BCrypt.Net.BCrypt.Verify(senha, hash);
}

/// <summary>RF02: gera o JWT (curto) com o id e o perfil do usuário e o token de atualização (revogável).</summary>
internal sealed class GeradorTokenJwt(IOptions<OpcoesJwt> opcoes, IRelogio relogio) : IGeradorToken
{
    public NovoTokenAtualizacao GerarAtualizacao()
    {
        var valor = Base64UrlEncoder.Encode(RandomNumberGenerator.GetBytes(32));
        var expiraEm = relogio.Agora.AddDays(Math.Max(1, opcoes.Value.AtualizacaoDias));
        return new NovoTokenAtualizacao(valor, CalcularHashAtualizacao(valor), expiraEm);
    }

    public string CalcularHashAtualizacao(string valor) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(valor)));

    public TokenGerado Gerar(Usuario usuario)
    {
        var config = opcoes.Value;
        var expiraEm = relogio.Agora.Add(config.Validade);
        var claims = new[]
        {
            new Claim(OpcoesJwt.ClaimId, usuario.Id.ToString()),
            new Claim(JwtRegisteredClaimNames.Email, usuario.Email),
            new Claim(OpcoesJwt.ClaimNome, usuario.Nome),
            new Claim(OpcoesJwt.ClaimPerfil, usuario.Perfil.ToString())
        };

        var token = new JwtSecurityToken(
            issuer: config.Emissor,
            audience: config.Audiencia,
            claims: claims,
            notBefore: relogio.Agora,
            expires: expiraEm,
            signingCredentials: new SigningCredentials(config.ChaveAssinatura(), SecurityAlgorithms.HmacSha256));

        return new TokenGerado(new JwtSecurityTokenHandler().WriteToken(token), expiraEm);
    }
}

internal sealed class RelogioSistema : IRelogio
{
    public DateTime Agora => DateTime.UtcNow;
}
