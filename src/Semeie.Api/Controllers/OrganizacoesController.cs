using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Semeie.Api.Erros;
using Semeie.Application.Comum;
using Semeie.Application.Dtos;
using Semeie.Application.Servicos;

namespace Semeie.Api.Controllers;

/// <summary>Cadastro e consulta de organizações (RF06, RF07, RF09 e RF10).</summary>
[Route("api/organizacoes")]
[Authorize]
[ProducesResponseType(typeof(RespostaErro), StatusCodes.Status401Unauthorized)]
public sealed class OrganizacoesController(OrganizacaoService servico) : ApiControllerBase
{
    /// <summary>Solicita o cadastro da organização do usuário logado. Ela fica Pendente até a análise do administrador.</summary>
    /// <response code="201">Cadastro enviado para análise.</response>
    /// <response code="400">Dados inválidos (CNPJ, categorias).</response>
    /// <response code="403">O usuário não tem o perfil Organizacao.</response>
    /// <response code="409">O usuário já tem organização ou o CNPJ já está em uso (RN12).</response>
    [HttpPost]
    [Authorize(Roles = Perfis.Organizacao)]
    [ProducesResponseType(typeof(OrganizacaoResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<OrganizacaoResponse>> Solicitar(OrganizacaoRequest requisicao, CancellationToken ct)
    {
        var organizacao = await servico.SolicitarCadastroAsync(UsuarioId, requisicao, ct);
        return CreatedAtAction(nameof(Obter), new { id = organizacao.Id }, organizacao);
    }

    /// <summary>Lista as organizações verificadas, com filtros por cidade e categoria aceita.</summary>
    /// <response code="200">Página de organizações verificadas.</response>
    [HttpGet]
    [ProducesResponseType(typeof(ResultadoPaginado<OrganizacaoResponse>), StatusCodes.Status200OK)]
    public async Task<ActionResult<ResultadoPaginado<OrganizacaoResponse>>> ListarVerificadas(
        [FromQuery] ConsultaOrganizacoes consulta, CancellationToken ct) =>
        Ok(await servico.ListarVerificadasAsync(consulta, ct));

    /// <summary>Consulta uma organização. Não verificadas só aparecem para o responsável e o administrador.</summary>
    /// <response code="200">Organização encontrada.</response>
    /// <response code="404">Organização inexistente ou não visível.</response>
    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(OrganizacaoResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<OrganizacaoResponse>> Obter(Guid id, CancellationToken ct) =>
        Ok(await servico.ObterAsync(id, UsuarioAtual, ct));

    /// <summary>Consulta a organização do usuário logado, com status e motivo de reprovação.</summary>
    /// <response code="200">Organização do usuário.</response>
    /// <response code="404">O usuário ainda não cadastrou organização.</response>
    [HttpGet("minha")]
    [Authorize(Roles = Perfis.Organizacao)]
    [ProducesResponseType(typeof(OrganizacaoResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<OrganizacaoResponse>> ObterMinha(CancellationToken ct) =>
        Ok(await servico.ObterDoResponsavelAsync(UsuarioId, ct));

    /// <summary>Atualiza os dados da organização. Se estava reprovada, é reenviada para análise (RF09).</summary>
    /// <response code="200">Dados atualizados.</response>
    /// <response code="400">Dados inválidos.</response>
    /// <response code="404">O usuário ainda não cadastrou organização.</response>
    /// <response code="409">CNPJ já em uso ou organização desativada.</response>
    [HttpPut("minha")]
    [Authorize(Roles = Perfis.Organizacao)]
    [ProducesResponseType(typeof(OrganizacaoResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<OrganizacaoResponse>> AtualizarMinha(OrganizacaoRequest requisicao, CancellationToken ct) =>
        Ok(await servico.AtualizarDoResponsavelAsync(UsuarioId, requisicao, ct));
}
