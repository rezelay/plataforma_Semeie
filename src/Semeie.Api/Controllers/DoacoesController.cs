using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Semeie.Api.Erros;
using Semeie.Application.Comum;
using Semeie.Application.Dtos;
using Semeie.Application.Servicos;

namespace Semeie.Api.Controllers;

/// <summary>
/// Doações (RF12 a RF20 e RF24). Fluxo: Cadastrada → Aceita → ColetaAgendada → Coletada → Entregue (RN07).
/// </summary>
[Route("api/doacoes")]
[Authorize]
[ProducesResponseType(typeof(RespostaErro), StatusCodes.Status401Unauthorized)]
[ProducesResponseType(typeof(RespostaErro), StatusCodes.Status403Forbidden)]
public sealed class DoacoesController(DoacaoService servico) : ApiControllerBase
{
    /// <summary>Cadastra uma doação com status Cadastrada (RF12).</summary>
    /// <remarks>
    /// Regras aplicadas: validade não vencida (RN02); perecível com validade de pelo menos 48 horas (RN03);
    /// quantidade maior que zero e unidade Kg, Unidades ou Cestas (RN04); para restaurantes, alimento preparado
    /// há no máximo 1 dia e exposto em vitrine (RN13).
    /// </remarks>
    /// <response code="201">Doação cadastrada.</response>
    /// <response code="400">Dado inválido. O campo é indicado em "erros".</response>
    [HttpPost]
    [Authorize(Roles = Perfis.Doador)]
    [ProducesResponseType(typeof(DoacaoResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<DoacaoResponse>> Cadastrar(DoacaoRequest requisicao, CancellationToken ct)
    {
        var doacao = await servico.CadastrarAsync(UsuarioId, requisicao, ct);
        return CreatedAtAction(nameof(Obter), new { id = doacao.Id }, doacao);
    }

    /// <summary>Lista as doações do doador logado, com filtro por status (RF19).</summary>
    /// <response code="200">Página de doações.</response>
    [HttpGet("minhas")]
    [Authorize(Roles = Perfis.Doador)]
    [ProducesResponseType(typeof(ResultadoPaginado<DoacaoResponse>), StatusCodes.Status200OK)]
    public async Task<ActionResult<ResultadoPaginado<DoacaoResponse>>> ListarMinhas(
        [FromQuery] ConsultaDoacoes consulta, CancellationToken ct) =>
        Ok(await servico.ListarDoDoadorAsync(UsuarioId, consulta, ct));

    /// <summary>Lista as doações direcionadas à organização do usuário logado, com filtro por status (RF19).</summary>
    /// <response code="200">Página de doações.</response>
    [HttpGet("recebidas")]
    [Authorize(Roles = Perfis.Organizacao)]
    [ProducesResponseType(typeof(ResultadoPaginado<DoacaoResponse>), StatusCodes.Status200OK)]
    public async Task<ActionResult<ResultadoPaginado<DoacaoResponse>>> ListarRecebidas(
        [FromQuery] ConsultaDoacoes consulta, CancellationToken ct) =>
        Ok(await servico.ListarRecebidasAsync(UsuarioId, consulta, ct));

    /// <summary>Consulta uma doação. Permitido ao doador, à organização de destino e ao administrador.</summary>
    /// <response code="200">Doação encontrada.</response>
    /// <response code="404">Doação inexistente.</response>
    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(DoacaoResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<DoacaoResponse>> Obter(Guid id, CancellationToken ct) =>
        Ok(await servico.ObterAsync(UsuarioAtual, id, ct));

    /// <summary>Edita a doação enquanto ela não foi coletada (RF18).</summary>
    /// <response code="200">Doação atualizada.</response>
    /// <response code="400">Dado inválido.</response>
    /// <response code="404">Doação inexistente.</response>
    /// <response code="409">A doação já foi coletada, entregue ou cancelada.</response>
    [HttpPut("{id:guid}")]
    [Authorize(Roles = Perfis.Doador)]
    [ProducesResponseType(typeof(DoacaoResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<DoacaoResponse>> Editar(Guid id, DoacaoRequest requisicao, CancellationToken ct) =>
        Ok(await servico.EditarAsync(UsuarioId, id, requisicao, ct));

    /// <summary>Indica organizações verificadas da cidade do doador que aceitam a categoria do alimento (RF13).</summary>
    /// <response code="200">Página de organizações sugeridas.</response>
    /// <response code="404">Doação inexistente.</response>
    [HttpGet("{id:guid}/destinos-sugeridos")]
    [Authorize(Roles = Perfis.Doador)]
    [ProducesResponseType(typeof(ResultadoPaginado<OrganizacaoResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ResultadoPaginado<OrganizacaoResponse>>> SugerirDestinos(
        Guid id, [FromQuery] ConsultaPaginada consulta, CancellationToken ct) =>
        Ok(await servico.SugerirDestinosAsync(UsuarioId, id, consulta, ct));

    /// <summary>Direciona a doação a uma das organizações indicadas, que tem 24 horas para responder (RF14, RN05, RN06).</summary>
    /// <response code="200">Doação direcionada.</response>
    /// <response code="404">Doação ou organização inexistente.</response>
    /// <response code="409">A doação já está com outra organização ou a organização não pode recebê-la.</response>
    [HttpPost("{id:guid}/direcionamento")]
    [Authorize(Roles = Perfis.Doador)]
    [ProducesResponseType(typeof(DoacaoResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<DoacaoResponse>> Direcionar(Guid id, DirecionamentoRequest requisicao, CancellationToken ct) =>
        Ok(await servico.DirecionarAsync(UsuarioId, id, requisicao.OrganizacaoId!.Value, ct));

    /// <summary>Vincula a doação a uma campanha ativa ("Apoiar campanha"), enviando-a à organização da campanha (RF24).</summary>
    /// <response code="200">Doação vinculada.</response>
    /// <response code="404">Doação ou campanha inexistente.</response>
    /// <response code="409">Campanha encerrada (RN11), categoria ou unidade diferentes, ou doação já direcionada.</response>
    [HttpPost("{id:guid}/vinculo-campanha")]
    [Authorize(Roles = Perfis.Doador)]
    [ProducesResponseType(typeof(DoacaoResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<DoacaoResponse>> VincularCampanha(Guid id, VinculoCampanhaRequest requisicao, CancellationToken ct) =>
        Ok(await servico.VincularCampanhaAsync(UsuarioId, id, requisicao.CampanhaId!.Value, ct));

    /// <summary>A organização de destino aceita a doação (RF15). Exige organização verificada (RN01).</summary>
    /// <response code="200">Doação aceita.</response>
    /// <response code="404">Doação inexistente.</response>
    /// <response code="409">Etapa inválida (RN07) ou prazo de 24 horas expirado (RN06).</response>
    [HttpPost("{id:guid}/aceite")]
    [Authorize(Roles = Perfis.Organizacao)]
    [ProducesResponseType(typeof(DoacaoResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<DoacaoResponse>> Aceitar(Guid id, CancellationToken ct) =>
        Ok(await servico.AceitarAsync(UsuarioId, id, ct));

    /// <summary>A organização de destino recusa a doação, com motivo. A doação volta a ficar disponível (RF15).</summary>
    /// <response code="200">Doação recusada e liberada.</response>
    /// <response code="400">Motivo não informado.</response>
    /// <response code="404">Doação inexistente.</response>
    /// <response code="409">A doação já foi aceita.</response>
    [HttpPost("{id:guid}/recusa")]
    [Authorize(Roles = Perfis.Organizacao)]
    [ProducesResponseType(typeof(DoacaoResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<DoacaoResponse>> Recusar(Guid id, MotivoRequest requisicao, CancellationToken ct) =>
        Ok(await servico.RecusarAsync(UsuarioId, id, requisicao.Motivo, ct));

    /// <summary>Agenda (ou reagenda) a data e o horário da coleta de uma doação aceita (RF16).</summary>
    /// <remarks>Pode ser feito pelo doador ou pela organização de destino.</remarks>
    /// <response code="200">Coleta agendada.</response>
    /// <response code="400">Data no passado ou depois da validade.</response>
    /// <response code="404">Doação inexistente.</response>
    /// <response code="409">A doação ainda não foi aceita (RN07).</response>
    [HttpPost("{id:guid}/agendamento")]
    [Authorize(Roles = Perfis.DoadorOuOrganizacao)]
    [ProducesResponseType(typeof(DoacaoResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<DoacaoResponse>> AgendarColeta(Guid id, AgendamentoRequest requisicao, CancellationToken ct) =>
        Ok(await servico.AgendarColetaAsync(UsuarioAtual, id, requisicao.DataHoraColeta!.Value, ct));

    /// <summary>A organização registra que coletou os alimentos (RF17).</summary>
    /// <response code="200">Coleta registrada.</response>
    /// <response code="404">Doação inexistente.</response>
    /// <response code="409">A coleta ainda não foi agendada (RN07).</response>
    [HttpPost("{id:guid}/coleta")]
    [Authorize(Roles = Perfis.Organizacao)]
    [ProducesResponseType(typeof(DoacaoResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<DoacaoResponse>> RegistrarColeta(Guid id, CancellationToken ct) =>
        Ok(await servico.RegistrarColetaAsync(UsuarioId, id, ct));

    /// <summary>A organização receptora confirma a entrega (RF17, RN09). Atualiza campanha e impacto (RN10).</summary>
    /// <response code="200">Entrega confirmada.</response>
    /// <response code="403">Somente a organização de destino pode confirmar.</response>
    /// <response code="404">Doação inexistente.</response>
    /// <response code="409">A doação ainda não foi coletada (RN07).</response>
    [HttpPost("{id:guid}/entrega")]
    [Authorize(Roles = Perfis.Organizacao)]
    [ProducesResponseType(typeof(DoacaoResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<DoacaoResponse>> ConfirmarEntrega(Guid id, CancellationToken ct) =>
        Ok(await servico.ConfirmarEntregaAsync(UsuarioId, id, ct));

    /// <summary>Cancela a doação (exclusão lógica, RN08).</summary>
    /// <remarks>O doador cancela somente antes da coleta. A organização de destino cancela informando o motivo.</remarks>
    /// <response code="200">Doação cancelada.</response>
    /// <response code="400">Motivo obrigatório para a organização.</response>
    /// <response code="404">Doação inexistente.</response>
    /// <response code="409">A doação já foi coletada, entregue ou cancelada.</response>
    [HttpPost("{id:guid}/cancelamento")]
    [Authorize(Roles = Perfis.DoadorOuOrganizacao)]
    [ProducesResponseType(typeof(DoacaoResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(RespostaErro), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<DoacaoResponse>> Cancelar(Guid id, CancelamentoRequest requisicao, CancellationToken ct) =>
        Ok(await servico.CancelarAsync(UsuarioAtual, id, requisicao.Motivo, ct));
}
