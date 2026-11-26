using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Semeie.Api.Erros;
using Semeie.Application.Comum;
using Semeie.Application.Dtos;
using Semeie.Application.Interfaces;
using Semeie.Application.Servicos;

namespace Semeie.Api.Controllers;

/// <summary>Notificações do usuário logado (RF20).</summary>
[Route("api/notificacoes")]
[Authorize]
[ProducesResponseType(typeof(RespostaErro), StatusCodes.Status401Unauthorized)]
public sealed class NotificacoesController(NotificacaoService servico) : ApiControllerBase
{
    /// <summary>Lista as notificações, das mais recentes para as mais antigas.</summary>
    /// <response code="200">Página de notificações.</response>
    [HttpGet]
    [ProducesResponseType(typeof(ResultadoPaginado<NotificacaoResponse>), StatusCodes.Status200OK)]
    public async Task<ActionResult<ResultadoPaginado<NotificacaoResponse>>> Listar(
        [FromQuery] ConsultaNotificacoes consulta, CancellationToken ct) =>
        Ok(await servico.ListarAsync(UsuarioId, consulta, ct));

    /// <summary>Marca uma notificação como lida.</summary>
    /// <response code="204">Notificação marcada como lida.</response>
    /// <response code="404">Notificação inexistente ou de outro usuário.</response>
    [HttpPatch("{id:guid}/lida")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> MarcarComoLida(Guid id, CancellationToken ct)
    {
        await servico.MarcarComoLidaAsync(UsuarioId, id, ct);
        return NoContent();
    }
}

/// <summary>Painel público de impacto (RF26).</summary>
[Route("api/impacto")]
[AllowAnonymous]
public sealed class ImpactoController(IConsultaImpacto consulta) : ApiControllerBase
{
    /// <summary>Indicadores calculados apenas com doações entregues (RN10). Rota pública.</summary>
    /// <response code="200">Indicadores de impacto.</response>
    [HttpGet]
    [ProducesResponseType(typeof(IndicadoresImpactoResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<IndicadoresImpactoResponse>> Obter(CancellationToken ct) =>
        Ok(await consulta.ObterAsync(ct));
}
