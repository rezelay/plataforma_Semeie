using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;
using Semeie.Api.Erros;
using Semeie.Application.Dtos;
using Semeie.Application.Servicos;
using Semeie.Infrastructure.Seguranca;

namespace Semeie.Api.Controllers;

/// <summary>Cadastro, login e sessão (rotas públicas).</summary>
[Route("api/auth")]
[AllowAnonymous]
public sealed class AuthController(AutenticacaoService servico, IOptions<OpcoesJwt> opcoesJwt) : ApiControllerBase
{
    /// <summary>Cookie HttpOnly com o token de atualização: o JavaScript da página não consegue lê-lo.</summary>
    public const string CookieAtualizacao = "semeie_atualizacao";

    /// <summary>Cadastra um doador ou o representante de uma organização (RF01).</summary>
    /// <remarks>
    /// O doador informa o tipoDoador: PessoaFisica (com CPF), Empresa ou Restaurante (com CNPJ).
    /// O representante de organização usa o perfil Organizacao e, depois do login, cadastra a organização em POST /api/organizacoes.
    /// </remarks>
    /// <response code="201">Conta criada. A senha é gravada apenas como hash BCrypt.</response>
    /// <response code="400">Dados inválidos (e-mail, CPF/CNPJ, senha fraca, perfil).</response>
    /// <response code="409">E-mail, CPF ou CNPJ já cadastrado (RN12).</response>
    [HttpPost("cadastro")]
    [ProducesResponseType(typeof(UsuarioResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<UsuarioResponse>> Cadastrar(CadastroUsuarioRequest requisicao, CancellationToken ct)
    {
        var usuario = await servico.CadastrarAsync(requisicao, ct);
        return CreatedAtAction(nameof(UsuariosController.ObterMeusDados), "Usuarios", null, usuario);
    }

    /// <summary>Autentica por e-mail e senha e devolve um token JWT curto (15 min por padrão) (RF02).</summary>
    /// <remarks>
    /// O token de atualização, usado para renovar o JWT, não vem no corpo: ele é gravado em um cookie HttpOnly.
    /// </remarks>
    /// <response code="200">Login realizado.</response>
    /// <response code="400">E-mail ou senha não informados.</response>
    /// <response code="401">Credenciais incorretas ou conta desativada. A mensagem não indica qual campo está errado.</response>
    [HttpPost("login")]
    [ProducesResponseType(typeof(LoginResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<LoginResponse>> Login(LoginRequest requisicao, CancellationToken ct)
    {
        var sessao = await servico.LoginAsync(requisicao, ct);
        Response.Cookies.Append(CookieAtualizacao, sessao.TokenAtualizacao, OpcoesCookie(sessao.TokenAtualizacaoExpiraEm));
        return Ok(sessao.Resposta);
    }

    /// <summary>Emite um novo JWT a partir do cookie de atualização (o navegador o envia sozinho).</summary>
    /// <response code="200">Novo token de acesso e dados do usuário.</response>
    /// <response code="401">Sem cookie, token revogado ou expirado, ou conta desativada.</response>
    [HttpPost("atualizar")]
    [ProducesResponseType(typeof(LoginResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<LoginResponse>> Atualizar(CancellationToken ct) =>
        Ok(await servico.RenovarAsync(Request.Cookies[CookieAtualizacao], ct));

    /// <summary>Encerra a sessão: revoga o token de atualização e apaga o cookie.</summary>
    /// <response code="204">Sessão encerrada (também quando não havia sessão).</response>
    [HttpPost("sair")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Sair(CancellationToken ct)
    {
        await servico.SairAsync(Request.Cookies[CookieAtualizacao], ct);
        Response.Cookies.Delete(CookieAtualizacao, OpcoesCookie(null));
        return NoContent();
    }

    /// <summary>Cookie só alcançável pelas rotas /api/auth, inacessível ao JavaScript e, por padrão, não enviado em requisições de outros sites.</summary>
    private CookieOptions OpcoesCookie(DateTime? expiraEm)
    {
        var sameSite = Enum.TryParse<SameSiteMode>(opcoesJwt.Value.CookieSameSite, ignoreCase: true, out var modo)
            ? modo
            : SameSiteMode.Lax;

        return new CookieOptions
        {
            HttpOnly = true,
            Secure = Request.IsHttps || sameSite == SameSiteMode.None,
            SameSite = sameSite,
            Path = "/api/auth",
            IsEssential = true,
            Expires = expiraEm is { } data ? new DateTimeOffset(DateTime.SpecifyKind(data, DateTimeKind.Utc)) : null
        };
    }
}
