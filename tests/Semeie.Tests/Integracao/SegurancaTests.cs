using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Semeie.Application.Dtos;
using Semeie.Domain.Enums;
using Semeie.Infrastructure.Persistencia;
using Semeie.Infrastructure.Seguranca;
using Semeie.Tests.Suporte;

namespace Semeie.Tests.Integracao;

/// <summary>Revogação de sessão, concorrência e proteção de dados pessoais (LGPD).</summary>
public sealed class SegurancaTests(ApiFactory fabrica) : IClassFixture<ApiFactory>
{
    private readonly ClienteSemeie _api = new(fabrica);

    /// <summary>Cria um doador e faz login com um cliente próprio, que guarda o cookie HttpOnly entre as chamadas.</summary>
    private async Task<(HttpClient Http, UsuarioResponse Usuario, LoginResponse Login, HttpResponseMessage RespostaLogin)> EntrarAsync()
    {
        var cadastro = new
        {
            Nome = "Pessoa de Teste",
            Email = $"{Guid.NewGuid():N}@teste.org",
            Senha = ClienteSemeie.Senha,
            Documento = GeradorDocumentos.Cpf(),
            Cidade = ClienteSemeie.Cidade,
            Perfil = PerfilUsuario.Doador,
            TipoDoador = TipoDoador.PessoaFisica
        };
        var usuario = await ClienteSemeie.LerAsync<UsuarioResponse>(
            await _api.PostAsync("/api/auth/cadastro", cadastro), HttpStatusCode.Created);

        var http = fabrica.CreateClient();
        var resposta = await http.PostAsJsonAsync("/api/auth/login", new { cadastro.Email, cadastro.Senha }, ClienteSemeie.Json);
        var corpo = await resposta.Content.ReadFromJsonAsync<LoginResponse>(ClienteSemeie.Json);
        return (http, usuario, corpo!, resposta);
    }

    [Fact(DisplayName = "Sessão: o token de atualização vai em cookie HttpOnly e renova o JWT")]
    public async Task Sessao_CookieHttpOnlyRenovaToken()
    {
        var (http, _, login, respostaLogin) = await EntrarAsync();

        var cookie = Assert.Single(respostaLogin.Headers.GetValues("Set-Cookie"));
        Assert.Contains("httponly", cookie, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain(ValorDoCookie(cookie), login.Token);

        var renovado = await ClienteSemeie.LerAsync<LoginResponse>(await http.PostAsync("/api/auth/atualizar", null));
        Assert.False(string.IsNullOrWhiteSpace(renovado.Token));
    }

    [Fact(DisplayName = "Sessão: sem cookie a renovação responde 401")]
    public async Task Sessao_SemCookieResponde401()
    {
        using var http = fabrica.CreateClient();
        var resposta = await http.PostAsync("/api/auth/atualizar", null);
        Assert.Equal(HttpStatusCode.Unauthorized, resposta.StatusCode);
    }

    [Fact(DisplayName = "Sessão: o logout revoga o token de atualização")]
    public async Task Sessao_LogoutRevogaRenovacao()
    {
        var (http, _, _, _) = await EntrarAsync();

        Assert.Equal(HttpStatusCode.NoContent, (await http.PostAsync("/api/auth/sair", null)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await http.PostAsync("/api/auth/atualizar", null)).StatusCode);
    }

    [Fact(DisplayName = "Sessão: conta desativada não consegue renovar o token")]
    public async Task Sessao_ContaDesativadaNaoRenova()
    {
        var (http, _, login, _) = await EntrarAsync();

        var desativar = new HttpRequestMessage(HttpMethod.Delete, "/api/usuarios/me");
        desativar.Headers.Authorization = new AuthenticationHeaderValue("Bearer", login.Token);
        Assert.Equal(HttpStatusCode.NoContent, (await http.SendAsync(desativar)).StatusCode);

        Assert.Equal(HttpStatusCode.Unauthorized, (await http.PostAsync("/api/auth/atualizar", null)).StatusCode);
    }

    [Fact(DisplayName = "LGPD: documento mascarado na resposta e criptografado em repouso")]
    public async Task Lgpd_DocumentoMascaradoECriptografado()
    {
        var (_, usuario, _, _) = await EntrarAsync();

        Assert.StartsWith("***.", usuario.Documento);
        Assert.EndsWith("-**", usuario.Documento);

        var hash = fabrica.ConsultarBanco(db => db.Entry(db.Usuarios.Single(u => u.Id == usuario.Id)).Property("DocumentoHash").CurrentValue);
        Assert.NotNull(hash);

        var protetor = fabrica.Services.GetRequiredService<IProtetorDados>();
        var cifrado = protetor.Proteger("52601815906");
        Assert.DoesNotContain("52601815906", cifrado);
        Assert.NotEqual(cifrado, protetor.Proteger("52601815906"));
        Assert.Equal("52601815906", protetor.Revelar(cifrado));
        Assert.Equal(protetor.Hash("52601815906"), protetor.Hash("52601815906"));
    }

    [Fact(DisplayName = "LGPD: desativar a conta anonimiza os dados pessoais")]
    public async Task Lgpd_DesativacaoAnonimiza()
    {
        var (http, usuario, login, _) = await EntrarAsync();

        var desativar = new HttpRequestMessage(HttpMethod.Delete, "/api/usuarios/me");
        desativar.Headers.Authorization = new AuthenticationHeaderValue("Bearer", login.Token);
        Assert.Equal(HttpStatusCode.NoContent, (await http.SendAsync(desativar)).StatusCode);

        var admin = await _api.AdminAsync();
        var anonimo = await ClienteSemeie.LerAsync<UsuarioResponse>(
            await _api.GetAsync($"/api/admin/usuarios/{usuario.Id}", admin.Token));

        Assert.False(anonimo.Ativo);
        Assert.Equal("Usuário removido", anonimo.Nome);
        Assert.NotEqual(usuario.Email, anonimo.Email);
        Assert.Equal(string.Empty, anonimo.Documento);

        var hash = fabrica.ConsultarBanco(db => db.Entry(db.Usuarios.Single(u => u.Id == usuario.Id)).Property("DocumentoHash").CurrentValue);
        Assert.Null(hash);
    }

    [Fact(DisplayName = "Concorrência: a segunda gravação simultânea na mesma campanha falha em vez de perder a soma")]
    public async Task Concorrencia_SegundaGravacaoFalha()
    {
        var (organizacao, _) = await _api.CriarOrganizacaoVerificadaAsync();
        var campanha = await ClienteSemeie.LerAsync<CampanhaResponse>(await _api.PostAsync("/api/campanhas", new CampanhaRequest
        {
            Titulo = "Cestas", Descricao = "Campanha de teste", Categoria = CategoriaAlimento.CestaBasica, Meta = 100,
            Unidade = UnidadeMedida.Cestas, Cidade = ClienteSemeie.Cidade,
            DataTermino = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(10)
        }, organizacao.Token), HttpStatusCode.Created);

        using var escopoA = fabrica.Services.CreateScope();
        using var escopoB = fabrica.Services.CreateScope();
        var dbA = escopoA.ServiceProvider.GetRequiredService<SemeieDbContext>();
        var dbB = escopoB.ServiceProvider.GetRequiredService<SemeieDbContext>();
        var a = await dbA.Campanhas.SingleAsync(c => c.Id == campanha.Id);
        var b = await dbB.Campanhas.SingleAsync(c => c.Id == campanha.Id);

        a.RegistrarEntrega(10);
        b.RegistrarEntrega(20);
        await dbA.SaveChangesAsync();

        await Assert.ThrowsAsync<DbUpdateConcurrencyException>(() => dbB.SaveChangesAsync());

        var atual = await ClienteSemeie.LerAsync<CampanhaResponse>(await _api.GetAsync($"/api/campanhas/{campanha.Id}"));
        Assert.Equal(10, atual.QuantidadeArrecadada);
    }

    /// <summary>Valor do cookie ("nome=valor; path=..."): só a parte depois do "=" e antes do ";".</summary>
    private static string ValorDoCookie(string setCookie) =>
        setCookie.Split(';')[0].Split('=', 2)[1];
}
