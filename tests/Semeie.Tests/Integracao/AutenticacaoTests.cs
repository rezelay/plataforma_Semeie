using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Text;
using Microsoft.IdentityModel.Tokens;
using Semeie.Application.Dtos;
using Semeie.Domain.Enums;
using Semeie.Tests.Suporte;

namespace Semeie.Tests.Integracao;

/// <summary>Critérios de aceitação CA01 a CA04.</summary>
public sealed class AutenticacaoTests(ApiFactory fabrica) : IClassFixture<ApiFactory>
{
    private readonly ClienteSemeie _api = new(fabrica);

    [Fact(DisplayName = "CA01: cadastro válido responde 201 e grava a senha só como hash")]
    public async Task Ca01_CadastroGravaHash()
    {
        var cadastro = ClienteSemeie.NovoCadastro(PerfilUsuario.Doador, TipoDoador.PessoaFisica);
        var usuario = await ClienteSemeie.LerAsync<UsuarioResponse>(
            await _api.PostAsync("/api/auth/cadastro", cadastro), HttpStatusCode.Created);

        var hash = fabrica.ConsultarBanco(db => db.Usuarios.Single(u => u.Id == usuario.Id).SenhaHash);
        Assert.NotEqual(ClienteSemeie.Senha, hash);
        Assert.StartsWith("$2", hash);
        Assert.True(BCrypt.Net.BCrypt.Verify(ClienteSemeie.Senha, hash));
    }

    [Fact(DisplayName = "CA02: e-mail ou documento repetido responde 409 e não cria a conta")]
    public async Task Ca02_DuplicadoResponde409()
    {
        var doador = await _api.CriarDoadorAsync();
        var mesmoEmail = new
        {
            Nome = "Outra pessoa", doador.Email, Senha = ClienteSemeie.Senha, Documento = GeradorDocumentos.Cpf(),
            Cidade = "Brasília", Perfil = PerfilUsuario.Doador, TipoDoador = TipoDoador.PessoaFisica
        };
        var totalAntes = fabrica.ConsultarBanco(db => db.Usuarios.Count());

        var erro = await ClienteSemeie.LerErroAsync(await _api.PostAsync("/api/auth/cadastro", mesmoEmail), HttpStatusCode.Conflict);

        Assert.Equal("CONFLITO", erro.Codigo);
        Assert.Equal(totalAntes, fabrica.ConsultarBanco(db => db.Usuarios.Count()));
    }

    [Fact(DisplayName = "CA03: login correto devolve token; incorreto responde 401 sem indicar o campo")]
    public async Task Ca03_Login()
    {
        var doador = await _api.CriarDoadorAsync();
        Assert.False(string.IsNullOrWhiteSpace(doador.Token));

        var senhaErrada = await ClienteSemeie.LerErroAsync(
            await _api.PostAsync("/api/auth/login", new { doador.Email, Senha = "Errada123" }), HttpStatusCode.Unauthorized);
        var emailErrado = await ClienteSemeie.LerErroAsync(
            await _api.PostAsync("/api/auth/login", new { Email = "ninguem@teste.org", Senha = ClienteSemeie.Senha }),
            HttpStatusCode.Unauthorized);

        Assert.Equal(senhaErrada.Mensagem, emailErrado.Mensagem);
    }

    [Fact(DisplayName = "CA04: sem token ou com token expirado responde 401; perfil errado responde 403")]
    public async Task Ca04_TokenEPerfil()
    {
        var doador = await _api.CriarDoadorAsync();

        var semToken = await _api.GetAsync("/api/usuarios/me");
        var expirado = await _api.GetAsync("/api/usuarios/me", TokenExpirado(doador.Id));
        var perfilErrado = await _api.GetAsync("/api/admin/usuarios", doador.Token);

        Assert.Equal("NAO_AUTENTICADO", (await ClienteSemeie.LerErroAsync(semToken, HttpStatusCode.Unauthorized)).Codigo);
        Assert.Equal(HttpStatusCode.Unauthorized, expirado.StatusCode);
        Assert.Equal("ACESSO_NEGADO", (await ClienteSemeie.LerErroAsync(perfilErrado, HttpStatusCode.Forbidden)).Codigo);
    }

    private static string TokenExpirado(Guid usuarioId)
    {
        var chave = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(ApiFactory.ChaveJwt));
        var token = new JwtSecurityToken(
            issuer: "Semeie",
            audience: "Semeie",
            claims: [new("sub", usuarioId.ToString()), new("role", nameof(PerfilUsuario.Doador))],
            notBefore: DateTime.UtcNow.AddHours(-3),
            expires: DateTime.UtcNow.AddHours(-1),
            signingCredentials: new SigningCredentials(chave, SecurityAlgorithms.HmacSha256));
        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
