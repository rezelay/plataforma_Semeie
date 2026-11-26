using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Semeie.Api.Erros;
using Semeie.Application.Comum;
using Semeie.Application.Dtos;
using Semeie.Application.Servicos;

namespace Semeie.Api.Controllers;

/// <summary>Campanhas de arrecadação (RF21 a RF25). A listagem e a consulta são públicas (RNF03).</summary>
[Route("api/campanhas")]
public sealed class CampanhasController(CampanhaService servico) : ApiControllerBase
{
    /// <summary>Cria uma campanha. Somente organizações verificadas (RF21, RN01).</summary>
    /// <response code="201">Campanha criada como Ativa.</response>
    /// <response code="400">Dados inválidos (meta, data de término).</response>
    /// <response code="401">Token ausente ou inválido.</response>
    /// <response code="403">Perfil não autorizado ou organização não verificada.</response>
    [HttpPost]
    [Authorize(Roles = Perfis.Organizacao)]
    [ProducesResponseType(typeof(CampanhaResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<CampanhaResponse>> Criar(CampanhaRequest requisicao, CancellationToken ct)
    {
        var campanha = await servico.CriarAsync(UsuarioId, requisicao, ct);
        return CreatedAtAction(nameof(Obter), new { id = campanha.Id }, campanha);
    }

    /// <summary>Lista as campanhas ativas e dentro do prazo, com filtros por categoria e cidade (RF23). Pública.</summary>
    /// <response code="200">Página de campanhas ativas.</response>
    [HttpGet]
    [AllowAnonymous]
    [ProducesResponseType(typeof(ResultadoPaginado<CampanhaResponse>), StatusCodes.Status200OK)]
    public async Task<ActionResult<ResultadoPaginado<CampanhaResponse>>> ListarAtivas(
        [FromQuery] ConsultaCampanhas consulta, CancellationToken ct) =>
        Ok(await servico.ListarAtivasAsync(consulta, ct));

    /// <summary>Consulta uma campanha com o progresso em quantidade e percentual (RF25). Pública.</summary>
    /// <response code="200">Campanha encontrada.</response>
    /// <response code="404">Campanha inexistente.</response>
    [HttpGet("{id:guid}")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(CampanhaResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<CampanhaResponse>> Obter(Guid id, CancellationToken ct) =>
        Ok(await servico.ObterAsync(id, ct));

    /// <summary>Lista as campanhas da organização do usuário logado, em qualquer status.</summary>
    /// <response code="200">Página de campanhas.</response>
    /// <response code="401">Token ausente ou inválido.</response>
    /// <response code="403">Perfil não autorizado ou usuário sem organização.</response>
    [HttpGet("minhas")]
    [Authorize(Roles = Perfis.Organizacao)]
    [ProducesResponseType(typeof(ResultadoPaginado<CampanhaResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<ResultadoPaginado<CampanhaResponse>>> ListarMinhas(
        [FromQuery] ConsultaCampanhasPorStatus consulta, CancellationToken ct) =>
        Ok(await servico.ListarDaOrganizacaoAsync(UsuarioId, consulta, ct));

    /// <summary>Edita uma campanha ativa da própria organização (RF22).</summary>
    /// <response code="200">Campanha atualizada.</response>
    /// <response code="400">Dados inválidos.</response>
    /// <response code="401">Token ausente ou inválido.</response>
    /// <response code="403">A campanha é de outra organização.</response>
    /// <response code="404">Campanha inexistente.</response>
    /// <response code="409">A campanha não está ativa.</response>
    [HttpPut("{id:guid}")]
    [Authorize(Roles = Perfis.Organizacao)]
    [ProducesResponseType(typeof(CampanhaResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<CampanhaResponse>> Atualizar(Guid id, CampanhaRequest requisicao, CancellationToken ct) =>
        Ok(await servico.AtualizarAsync(UsuarioId, id, requisicao, ct));

    /// <summary>Encerra uma campanha ativa da própria organização (RF22). Equivale à exclusão lógica.</summary>
    /// <response code="200">Campanha encerrada.</response>
    /// <response code="401">Token ausente ou inválido.</response>
    /// <response code="403">A campanha é de outra organização.</response>
    /// <response code="404">Campanha inexistente.</response>
    /// <response code="409">A campanha não está ativa.</response>
    [HttpPost("{id:guid}/encerramento")]
    [Authorize(Roles = Perfis.Organizacao)]
    [ProducesResponseType(typeof(CampanhaResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<CampanhaResponse>> Encerrar(Guid id, CancellationToken ct) =>
        Ok(await servico.EncerrarAsync(UsuarioId, id, ct));
}
