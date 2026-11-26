using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Semeie.Api.Erros;
using Semeie.Application.Dtos;
using Semeie.Application.Servicos;

namespace Semeie.Api.Controllers;

/// <summary>Cadastro e login (rotas públicas).</summary>
[Route("api/auth")]
[AllowAnonymous]
public sealed class AuthController(AutenticacaoService servico) : ApiControllerBase
{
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

    /// <summary>Autentica por e-mail e senha e devolve um token JWT válido por até 2 horas (RF02).</summary>
    /// <response code="200">Login realizado.</response>
    /// <response code="400">E-mail ou senha não informados.</response>
    /// <response code="401">Credenciais incorretas ou conta desativada. A mensagem não indica qual campo está errado.</response>
    [HttpPost("login")]
    [ProducesResponseType(typeof(LoginResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<LoginResponse>> Login(LoginRequest requisicao, CancellationToken ct) =>
        Ok(await servico.LoginAsync(requisicao, ct));
}
