using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Semeie.Api.Erros;
using Semeie.Application.Dtos;
using Semeie.Application.Servicos;

namespace Semeie.Api.Controllers;

/// <summary>Dados da conta do usuário logado (RF04 e RF05).</summary>
[Route("api/usuarios/me")]
[Authorize]
[ProducesResponseType(typeof(RespostaErro), StatusCodes.Status401Unauthorized)]
public sealed class UsuariosController(UsuarioService servico) : ApiControllerBase
{
    /// <summary>Consulta os próprios dados.</summary>
    /// <response code="200">Dados da conta, sem senha.</response>
    [HttpGet]
    [ProducesResponseType(typeof(UsuarioResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<UsuarioResponse>> ObterMeusDados(CancellationToken ct) =>
        Ok(await servico.ObterAsync(UsuarioId, ct));

    /// <summary>Atualiza nome, e-mail e cidade.</summary>
    /// <response code="200">Dados atualizados.</response>
    /// <response code="400">Dados inválidos.</response>
    /// <response code="409">E-mail já usado por outra conta (RN12).</response>
    [HttpPut]
    [ProducesResponseType(typeof(UsuarioResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<UsuarioResponse>> Atualizar(AtualizarUsuarioRequest requisicao, CancellationToken ct) =>
        Ok(await servico.AtualizarAsync(UsuarioId, requisicao, ct));

    /// <summary>Altera a própria senha, confirmando a senha atual.</summary>
    /// <response code="204">Senha alterada.</response>
    /// <response code="400">Senha atual incorreta ou nova senha fraca.</response>
    [HttpPut("senha")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> AlterarSenha(AlterarSenhaRequest requisicao, CancellationToken ct)
    {
        await servico.AlterarSenhaAsync(UsuarioId, requisicao, ct);
        return NoContent();
    }

    /// <summary>Desativa a própria conta. Se for responsável por uma organização, ela também é desativada.</summary>
    /// <response code="204">Conta desativada. O login deixa de funcionar.</response>
    /// <response code="409">A conta já estava desativada.</response>
    [HttpDelete]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Desativar(CancellationToken ct)
    {
        await servico.DesativarAsync(UsuarioId, ct);
        return NoContent();
    }
}
