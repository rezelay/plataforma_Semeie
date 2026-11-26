using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Semeie.Api.Erros;
using Semeie.Application.Comum;
using Semeie.Application.Dtos;
using Semeie.Application.Servicos;

namespace Semeie.Api.Controllers;

/// <summary>Módulo de administração: usuários, verificação de organizações, doações e campanhas (RF05, RF08, RF11, RF27).</summary>
[Route("api/admin")]
[Authorize(Roles = Perfis.Administrador)]
[ProducesResponseType(typeof(RespostaErro), StatusCodes.Status401Unauthorized)]
[ProducesResponseType(typeof(RespostaErro), StatusCodes.Status403Forbidden)]
public sealed class AdminController(
    UsuarioService usuarios,
    OrganizacaoService organizacoes,
    DoacaoService doacoes,
    CampanhaService campanhas) : ApiControllerBase
{
    /// <summary>Lista as contas, com filtros por perfil e situação (RF05).</summary>
    /// <response code="200">Página de usuários.</response>
    [HttpGet("usuarios")]
    [ProducesResponseType(typeof(ResultadoPaginado<UsuarioResponse>), StatusCodes.Status200OK)]
    public async Task<ActionResult<ResultadoPaginado<UsuarioResponse>>> ListarUsuarios(
        [FromQuery] ConsultaUsuarios consulta, CancellationToken ct) =>
        Ok(await usuarios.ListarAsync(consulta, ct));

    /// <summary>Consulta uma conta (RF05).</summary>
    /// <response code="200">Usuário encontrado.</response>
    /// <response code="404">Usuário inexistente.</response>
    [HttpGet("usuarios/{id:guid}")]
    [ProducesResponseType(typeof(UsuarioResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<UsuarioResponse>> ObterUsuario(Guid id, CancellationToken ct) =>
        Ok(await usuarios.ObterAsync(id, ct));

    /// <summary>Desativa qualquer conta (RF05).</summary>
    /// <response code="204">Conta desativada.</response>
    /// <response code="404">Usuário inexistente.</response>
    /// <response code="409">A conta já estava desativada.</response>
    [HttpDelete("usuarios/{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> DesativarUsuario(Guid id, CancellationToken ct)
    {
        await usuarios.DesativarAsync(id, ct);
        return NoContent();
    }

    /// <summary>Lista as organizações em qualquer status. Use status=Pendente para a fila de verificação.</summary>
    /// <response code="200">Página de organizações.</response>
    [HttpGet("organizacoes")]
    [ProducesResponseType(typeof(ResultadoPaginado<OrganizacaoResponse>), StatusCodes.Status200OK)]
    public async Task<ActionResult<ResultadoPaginado<OrganizacaoResponse>>> ListarOrganizacoes(
        [FromQuery] ConsultaOrganizacoesAdmin consulta, CancellationToken ct) =>
        Ok(await organizacoes.ListarTodasAsync(consulta, ct));

    /// <summary>Aprova uma organização pendente, que passa a Verificada (RF08).</summary>
    /// <response code="200">Organização verificada.</response>
    /// <response code="404">Organização inexistente.</response>
    /// <response code="409">A organização não está pendente.</response>
    [HttpPost("organizacoes/{id:guid}/aprovacao")]
    [ProducesResponseType(typeof(OrganizacaoResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<OrganizacaoResponse>> AprovarOrganizacao(Guid id, CancellationToken ct) =>
        Ok(await organizacoes.AprovarAsync(id, ct));

    /// <summary>Reprova uma organização pendente, registrando o motivo (RF08).</summary>
    /// <response code="200">Organização reprovada e notificada.</response>
    /// <response code="400">Motivo não informado.</response>
    /// <response code="404">Organização inexistente.</response>
    /// <response code="409">A organização não está pendente.</response>
    [HttpPost("organizacoes/{id:guid}/reprovacao")]
    [ProducesResponseType(typeof(OrganizacaoResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<OrganizacaoResponse>> ReprovarOrganizacao(Guid id, MotivoRequest requisicao, CancellationToken ct) =>
        Ok(await organizacoes.ReprovarAsync(id, requisicao.Motivo, ct));

    /// <summary>Desativa uma organização, que deixa de receber doações (RF11).</summary>
    /// <response code="204">Organização desativada.</response>
    /// <response code="404">Organização inexistente.</response>
    /// <response code="409">A organização já estava desativada.</response>
    [HttpDelete("organizacoes/{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> DesativarOrganizacao(Guid id, CancellationToken ct)
    {
        await organizacoes.DesativarAsync(id, ct);
        return NoContent();
    }

    /// <summary>Lista todas as doações, com filtro por status (RF27).</summary>
    /// <response code="200">Página de doações.</response>
    [HttpGet("doacoes")]
    [ProducesResponseType(typeof(ResultadoPaginado<DoacaoResponse>), StatusCodes.Status200OK)]
    public async Task<ActionResult<ResultadoPaginado<DoacaoResponse>>> ListarDoacoes(
        [FromQuery] ConsultaDoacoes consulta, CancellationToken ct) =>
        Ok(await doacoes.ListarTodasAsync(consulta, ct));

    /// <summary>Lista todas as campanhas, com filtro por status (RF27).</summary>
    /// <response code="200">Página de campanhas.</response>
    [HttpGet("campanhas")]
    [ProducesResponseType(typeof(ResultadoPaginado<CampanhaResponse>), StatusCodes.Status200OK)]
    public async Task<ActionResult<ResultadoPaginado<CampanhaResponse>>> ListarCampanhas(
        [FromQuery] ConsultaCampanhasPorStatus consulta, CancellationToken ct) =>
        Ok(await campanhas.ListarTodasAsync(consulta, ct));

    /// <summary>Cancela uma campanha que viola as regras da plataforma (RF27).</summary>
    /// <response code="200">Campanha cancelada.</response>
    /// <response code="400">Motivo não informado.</response>
    /// <response code="404">Campanha inexistente.</response>
    /// <response code="409">A campanha já estava cancelada.</response>
    [HttpPost("campanhas/{id:guid}/cancelamento")]
    [ProducesResponseType(typeof(CampanhaResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<CampanhaResponse>> CancelarCampanha(Guid id, MotivoRequest requisicao, CancellationToken ct) =>
        Ok(await campanhas.CancelarAsync(id, requisicao.Motivo, ct));
}
