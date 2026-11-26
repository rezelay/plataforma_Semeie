using Semeie.Application.Comum;
using Semeie.Application.Dtos;
using Semeie.Application.Interfaces;
using Semeie.Domain.Entidades;
using Semeie.Domain.Enums;
using Semeie.Domain.Excecoes;

namespace Semeie.Application.Servicos;

/// <summary>RF21 a RF25 e RF27: campanhas de arrecadação.</summary>
public sealed class CampanhaService(
    ICampanhaRepositorio campanhas,
    IOrganizacaoRepositorio organizacoes,
    IUnidadeDeTrabalho unidadeDeTrabalho,
    IRelogio relogio)
{
    /// <summary>RF21 e RN01: só organização verificada cria campanha.</summary>
    public async Task<CampanhaResponse> CriarAsync(Guid usuarioId, CampanhaRequest requisicao, CancellationToken ct)
    {
        var organizacao = await organizacoes.ObterVerificadaDoResponsavelAsync(usuarioId, ct);
        var campanha = Campanha.Criar(organizacao.Id, requisicao.ParaDominio(), relogio.Agora);

        campanhas.Adicionar(campanha);
        await unidadeDeTrabalho.SalvarAsync(ct);
        return campanha.ParaResposta(organizacao.Nome);
    }

    /// <summary>RF22: edição pela organização dona.</summary>
    public async Task<CampanhaResponse> AtualizarAsync(Guid usuarioId, Guid id, CampanhaRequest requisicao, CancellationToken ct)
    {
        var campanha = await ObterDaOrganizacaoAsync(usuarioId, id, ct);
        campanha.Atualizar(requisicao.ParaDominio(), relogio.Agora);
        await unidadeDeTrabalho.SalvarAsync(ct);
        return await ComNomeDaOrganizacaoAsync(campanha, ct);
    }

    /// <summary>RF22: encerramento manual pela organização dona.</summary>
    public async Task<CampanhaResponse> EncerrarAsync(Guid usuarioId, Guid id, CancellationToken ct)
    {
        var campanha = await ObterDaOrganizacaoAsync(usuarioId, id, ct);
        campanha.Encerrar();
        await unidadeDeTrabalho.SalvarAsync(ct);
        return await ComNomeDaOrganizacaoAsync(campanha, ct);
    }

    /// <summary>RF25: campanha com o progresso calculado.</summary>
    public async Task<CampanhaResponse> ObterAsync(Guid id, CancellationToken ct) =>
        await ComNomeDaOrganizacaoAsync(await ObterOuFalharAsync(id, ct), ct);

    /// <summary>RF23: campanhas ativas e dentro do prazo, com filtros por categoria e cidade.</summary>
    public Task<ResultadoPaginado<CampanhaResponse>> ListarAtivasAsync(ConsultaCampanhas consulta, CancellationToken ct) =>
        ListarAsync(new FiltroCampanhas(
            StatusCampanha.Ativa,
            Categoria: consulta.Categoria,
            Cidade: consulta.Cidade,
            AbertasEm: DateOnly.FromDateTime(relogio.Agora)), consulta, ct);

    public async Task<ResultadoPaginado<CampanhaResponse>> ListarDaOrganizacaoAsync(
        Guid usuarioId, ConsultaCampanhasPorStatus consulta, CancellationToken ct)
    {
        var organizacao = await organizacoes.ObterDoResponsavelOuNegarAsync(usuarioId, ct);
        return await ListarAsync(new FiltroCampanhas(consulta.Status, organizacao.Id), consulta, ct);
    }

    /// <summary>RF27: todas as campanhas, para o administrador.</summary>
    public Task<ResultadoPaginado<CampanhaResponse>> ListarTodasAsync(ConsultaCampanhasPorStatus consulta, CancellationToken ct) =>
        ListarAsync(new FiltroCampanhas(consulta.Status), consulta, ct);

    /// <summary>RF27: cancelamento pelo administrador.</summary>
    public async Task<CampanhaResponse> CancelarAsync(Guid id, string motivo, CancellationToken ct)
    {
        var campanha = await ObterOuFalharAsync(id, ct);
        campanha.Cancelar(motivo);
        await unidadeDeTrabalho.SalvarAsync(ct);
        return await ComNomeDaOrganizacaoAsync(campanha, ct);
    }

    private async Task<ResultadoPaginado<CampanhaResponse>> ListarAsync(
        FiltroCampanhas filtro, ConsultaPaginada consulta, CancellationToken ct)
    {
        var pagina = await campanhas.ListarAsync(filtro, consulta.ParaPaginacao(), ct);
        var nomes = await organizacoes.ObterNomesAsync(pagina.Itens.Select(c => c.OrganizacaoId).Distinct().ToList(), ct);
        return pagina.Mapear(c => c.ParaResposta(nomes.GetValueOrDefault(c.OrganizacaoId)));
    }

    /// <summary>Inclui o nome da organização responsável, exibido junto da campanha no front-end.</summary>
    private async Task<CampanhaResponse> ComNomeDaOrganizacaoAsync(Campanha campanha, CancellationToken ct)
    {
        var nomes = await organizacoes.ObterNomesAsync([campanha.OrganizacaoId], ct);
        return campanha.ParaResposta(nomes.GetValueOrDefault(campanha.OrganizacaoId));
    }

    private async Task<Campanha> ObterDaOrganizacaoAsync(Guid usuarioId, Guid id, CancellationToken ct)
    {
        var organizacao = await organizacoes.ObterVerificadaDoResponsavelAsync(usuarioId, ct);
        var campanha = await ObterOuFalharAsync(id, ct);
        if (campanha.OrganizacaoId != organizacao.Id)
            throw new AcessoNegadoException("Somente a organização responsável pode alterar esta campanha.");

        return campanha;
    }

    private Task<Campanha> ObterOuFalharAsync(Guid id, CancellationToken ct) =>
        campanhas.ObterPorIdAsync(id, ct).OuNaoEncontrado("Campanha não encontrada.");
}
