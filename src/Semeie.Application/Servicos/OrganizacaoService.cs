using Semeie.Application.Comum;
using Semeie.Application.Dtos;
using Semeie.Application.Interfaces;
using Semeie.Domain.Entidades;
using Semeie.Domain.Enums;
using Semeie.Domain.Excecoes;

namespace Semeie.Application.Servicos;

/// <summary>RF06 a RF11: cadastro, verificação e consulta de organizações.</summary>
public sealed class OrganizacaoService(
    IOrganizacaoRepositorio organizacoes,
    VerificadorUnicidade unicidade,
    Notificador notificador,
    IUnidadeDeTrabalho unidadeDeTrabalho,
    IRelogio relogio)
{
    /// <summary>RF06 e RF07: o usuário com perfil Organização solicita o cadastro, que fica Pendente.</summary>
    public async Task<OrganizacaoResponse> SolicitarCadastroAsync(Guid usuarioId, OrganizacaoRequest requisicao, CancellationToken ct)
    {
        if (await organizacoes.ObterPorResponsavelAsync(usuarioId, ct) is not null)
            throw new ConflitoException("Este usuário já possui uma organização cadastrada.");

        var organizacao = Organizacao.Criar(usuarioId, requisicao.ParaDominio(), relogio.Agora);
        await unicidade.GarantirDocumentoDisponivelAsync(organizacao.Cnpj, usuarioId, null, ct);

        organizacoes.Adicionar(organizacao);
        await unidadeDeTrabalho.SalvarAsync(ct);
        return organizacao.ParaResposta(cnpjCompleto: true);
    }

    public async Task<OrganizacaoResponse> ObterDoResponsavelAsync(Guid usuarioId, CancellationToken ct) =>
        (await ObterDoResponsavelOuFalharAsync(usuarioId, ct)).ParaResposta(cnpjCompleto: true);

    /// <summary>RF09: atualização dos dados. Se estava reprovada, volta para análise.</summary>
    public async Task<OrganizacaoResponse> AtualizarDoResponsavelAsync(Guid usuarioId, OrganizacaoRequest requisicao, CancellationToken ct)
    {
        var organizacao = await ObterDoResponsavelOuFalharAsync(usuarioId, ct);
        await unicidade.GarantirDocumentoDisponivelAsync(requisicao.Cnpj, usuarioId, organizacao.Id, ct);

        organizacao.Atualizar(requisicao.ParaDominio());
        await unidadeDeTrabalho.SalvarAsync(ct);
        return organizacao.ParaResposta(cnpjCompleto: true);
    }

    /// <summary>Organizações não verificadas só são visíveis ao responsável e ao administrador.</summary>
    public async Task<OrganizacaoResponse> ObterAsync(Guid id, UsuarioAutenticado solicitante, CancellationToken ct)
    {
        var organizacao = await ObterOuFalharAsync(id, ct);
        var ehAdministradorOuResponsavel = solicitante.Perfil == PerfilUsuario.Administrador
            || organizacao.UsuarioResponsavelId == solicitante.Id;

        return organizacao.EstaVerificada || ehAdministradorOuResponsavel
            ? organizacao.ParaResposta(cnpjCompleto: ehAdministradorOuResponsavel)
            : throw new NaoEncontradoException("Organização não encontrada.");
    }

    /// <summary>RF10: somente verificadas, com filtros por cidade e categoria.</summary>
    public async Task<ResultadoPaginado<OrganizacaoResponse>> ListarVerificadasAsync(ConsultaOrganizacoes consulta, CancellationToken ct)
    {
        var filtro = new FiltroOrganizacoes(StatusOrganizacao.Verificada, consulta.Cidade, consulta.Categoria);
        return (await organizacoes.ListarAsync(filtro, consulta.ParaPaginacao(), ct)).Mapear(o => o.ParaResposta());
    }

    public async Task<ResultadoPaginado<OrganizacaoResponse>> ListarTodasAsync(ConsultaOrganizacoesAdmin consulta, CancellationToken ct)
    {
        var filtro = new FiltroOrganizacoes(consulta.Status, consulta.Cidade);
        return (await organizacoes.ListarAsync(filtro, consulta.ParaPaginacao(), ct)).Mapear(o => o.ParaResposta(cnpjCompleto: true));
    }

    /// <summary>RF08: aprovação pelo administrador.</summary>
    public async Task<OrganizacaoResponse> AprovarAsync(Guid id, CancellationToken ct)
    {
        var organizacao = await ObterOuFalharAsync(id, ct);
        organizacao.Aprovar(relogio.Agora);
        notificador.Avisar(organizacao.UsuarioResponsavelId,
            $"A organização {organizacao.Nome} foi verificada e já pode receber doações e criar campanhas.");

        await unidadeDeTrabalho.SalvarAsync(ct);
        return organizacao.ParaResposta(cnpjCompleto: true);
    }

    /// <summary>RF08: reprovação com motivo. A organização é notificada e pode corrigir os dados.</summary>
    public async Task<OrganizacaoResponse> ReprovarAsync(Guid id, string motivo, CancellationToken ct)
    {
        var organizacao = await ObterOuFalharAsync(id, ct);
        organizacao.Reprovar(motivo, relogio.Agora);
        notificador.Avisar(organizacao.UsuarioResponsavelId,
            $"O cadastro da organização {organizacao.Nome} foi reprovado. Motivo: {organizacao.MotivoReprovacao} Corrija os dados e reenvie.");

        await unidadeDeTrabalho.SalvarAsync(ct);
        return organizacao.ParaResposta(cnpjCompleto: true);
    }

    /// <summary>RF11: desativação pelo administrador.</summary>
    public async Task DesativarAsync(Guid id, CancellationToken ct)
    {
        var organizacao = await ObterOuFalharAsync(id, ct);
        organizacao.Desativar();
        await unidadeDeTrabalho.SalvarAsync(ct);
    }

    private Task<Organizacao> ObterOuFalharAsync(Guid id, CancellationToken ct) =>
        organizacoes.ObterPorIdAsync(id, ct).OuNaoEncontrado("Organização não encontrada.");

    private Task<Organizacao> ObterDoResponsavelOuFalharAsync(Guid usuarioId, CancellationToken ct) =>
        organizacoes.ObterPorResponsavelAsync(usuarioId, ct)
            .OuNaoEncontrado("Você ainda não cadastrou uma organização.");
}
