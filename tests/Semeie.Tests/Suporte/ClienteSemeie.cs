using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Semeie.Api.Erros;
using Semeie.Application.Dtos;
using Semeie.Domain.Enums;

namespace Semeie.Tests.Suporte;

/// <summary>Usuário autenticado nos testes.</summary>
public sealed record Ator(Guid Id, string Email, string Token);

/// <summary>Atalhos para montar cenários chamando a API de verdade, pelo HTTP.</summary>
public sealed class ClienteSemeie(ApiFactory fabrica)
{
    public const string Senha = "Senha12345";
    public const string Cidade = "Brasília";

    public static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() }
    };

    private readonly HttpClient _http = fabrica.CreateClient();

    public Task<HttpResponseMessage> EnviarAsync(HttpMethod metodo, string rota, object? corpo = null, string? token = null)
    {
        var requisicao = new HttpRequestMessage(metodo, rota);
        if (corpo is not null)
            requisicao.Content = JsonContent.Create(corpo, options: Json);
        if (token is not null)
            requisicao.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return _http.SendAsync(requisicao);
    }

    public Task<HttpResponseMessage> PostAsync(string rota, object? corpo = null, string? token = null) =>
        EnviarAsync(HttpMethod.Post, rota, corpo ?? new { }, token);

    public Task<HttpResponseMessage> GetAsync(string rota, string? token = null) =>
        EnviarAsync(HttpMethod.Get, rota, token: token);

    public static async Task<T> LerAsync<T>(HttpResponseMessage resposta, HttpStatusCode esperado = HttpStatusCode.OK)
    {
        var corpo = await resposta.Content.ReadAsStringAsync();
        Assert.True(resposta.StatusCode == esperado, $"Esperado {(int)esperado}, recebido {(int)resposta.StatusCode}: {corpo}");
        return JsonSerializer.Deserialize<T>(corpo, Json)!;
    }

    public static Task<RespostaErro> LerErroAsync(HttpResponseMessage resposta, HttpStatusCode esperado) =>
        LerAsync<RespostaErro>(resposta, esperado);

    public static object NovoCadastro(PerfilUsuario perfil, TipoDoador? tipo = null, string cidade = Cidade) => new
    {
        Nome = $"Usuário {perfil}",
        Email = $"{Guid.NewGuid():N}@teste.org",
        Senha,
        Documento = tipo is TipoDoador.Empresa or TipoDoador.Restaurante ? GeradorDocumentos.Cnpj() : GeradorDocumentos.Cpf(),
        Cidade = cidade,
        Perfil = perfil,
        TipoDoador = tipo
    };

    public async Task<Ator> LoginAsync(string email, string senha)
    {
        var resposta = await LerAsync<LoginResponse>(await PostAsync("/api/auth/login", new { email, senha }));
        return new Ator(resposta.Usuario.Id, email, resposta.Token);
    }

    public Task<Ator> AdminAsync() => LoginAsync(ApiFactory.AdminEmail, ApiFactory.AdminSenha);

    public async Task<Ator> CriarUsuarioAsync(PerfilUsuario perfil, TipoDoador? tipo = null, string cidade = Cidade)
    {
        var cadastro = NovoCadastro(perfil, tipo, cidade);
        var usuario = await LerAsync<UsuarioResponse>(await PostAsync("/api/auth/cadastro", cadastro), HttpStatusCode.Created);
        return await LoginAsync(usuario.Email, Senha);
    }

    public Task<Ator> CriarDoadorAsync(string cidade = Cidade, TipoDoador tipo = TipoDoador.PessoaFisica) =>
        CriarUsuarioAsync(PerfilUsuario.Doador, tipo, cidade);

    /// <summary>Cria o usuário da organização e a organização, com status Pendente.</summary>
    public async Task<(Ator Responsavel, OrganizacaoResponse Organizacao)> CriarOrganizacaoPendenteAsync(
        string cidade = Cidade, params CategoriaAlimento[] categorias)
    {
        var responsavel = await CriarUsuarioAsync(PerfilUsuario.Organizacao);
        var corpo = new OrganizacaoRequest
        {
            Nome = "Organização de Teste",
            Cnpj = GeradorDocumentos.Cnpj(),
            Endereco = "Rua de Teste, 100",
            Cidade = cidade,
            Contato = "(61) 90000-0000",
            CategoriasAceitas = categorias.Length > 0 ? [.. categorias] : [CategoriaAlimento.Graos, CategoriaAlimento.CestaBasica]
        };
        var organizacao = await LerAsync<OrganizacaoResponse>(
            await PostAsync("/api/organizacoes", corpo, responsavel.Token), HttpStatusCode.Created);
        return (responsavel, organizacao);
    }

    /// <summary>Cria a organização e a aprova com o administrador.</summary>
    public async Task<(Ator Responsavel, OrganizacaoResponse Organizacao)> CriarOrganizacaoVerificadaAsync(
        string cidade = Cidade, params CategoriaAlimento[] categorias)
    {
        var (responsavel, organizacao) = await CriarOrganizacaoPendenteAsync(cidade, categorias);
        var admin = await AdminAsync();
        var aprovada = await LerAsync<OrganizacaoResponse>(
            await PostAsync($"/api/admin/organizacoes/{organizacao.Id}/aprovacao", token: admin.Token));
        return (responsavel, aprovada);
    }

    public static DoacaoRequest NovaDoacao(
        CategoriaAlimento categoria = CategoriaAlimento.Graos,
        decimal quantidade = 10,
        UnidadeMedida unidade = UnidadeMedida.Kg,
        int diasDeValidade = 30) => new()
    {
        Descricao = "Alimento de teste",
        Categoria = categoria,
        Quantidade = quantidade,
        Unidade = unidade,
        DataValidade = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(diasDeValidade),
        EnderecoColeta = "QNM 12, Ceilândia"
    };

    public async Task<DoacaoResponse> CadastrarDoacaoAsync(Ator doador, DoacaoRequest? doacao = null) =>
        await LerAsync<DoacaoResponse>(
            await PostAsync("/api/doacoes", doacao ?? NovaDoacao(), doador.Token), HttpStatusCode.Created);

    /// <summary>Executa uma etapa do fluxo da doação e devolve a resposta HTTP.</summary>
    public Task<HttpResponseMessage> EtapaAsync(Guid doacaoId, string etapa, Ator ator, object? corpo = null) =>
        PostAsync($"/api/doacoes/{doacaoId}/{etapa}", corpo, ator.Token);

    /// <summary>Leva a doação de Cadastrada até Coletada, direcionada à organização informada.</summary>
    public async Task<DoacaoResponse> LevarAteColetadaAsync(Ator doador, Ator organizacao, Guid organizacaoId, DoacaoRequest? doacao = null)
    {
        var cadastrada = await CadastrarDoacaoAsync(doador, doacao);
        await LerAsync<DoacaoResponse>(await EtapaAsync(cadastrada.Id, "direcionamento", doador, new { organizacaoId }));
        await LerAsync<DoacaoResponse>(await EtapaAsync(cadastrada.Id, "aceite", organizacao));
        await LerAsync<DoacaoResponse>(await EtapaAsync(cadastrada.Id, "agendamento", organizacao,
            new { dataHoraColeta = DateTimeOffset.UtcNow.AddDays(1) }));
        return await LerAsync<DoacaoResponse>(await EtapaAsync(cadastrada.Id, "coleta", organizacao));
    }
}
