using Microsoft.EntityFrameworkCore;
using Semeie.Application.Comum;
using Semeie.Application.Interfaces;
using Semeie.Domain.Entidades;
using Semeie.Domain.Enums;
using Semeie.Infrastructure.Persistencia;
using Semeie.Infrastructure.Persistencia.Configuracoes;
using Semeie.Infrastructure.Seguranca;

namespace Semeie.Infrastructure.Repositorios;

internal sealed class UsuarioRepositorio(SemeieDbContext contexto, IProtetorDados protetor) : IUsuarioRepositorio
{
    public Task<Usuario?> ObterPorIdAsync(Guid id, CancellationToken ct = default) =>
        contexto.Usuarios.FirstOrDefaultAsync(u => u.Id == id, ct);

    public Task<Usuario?> ObterPorEmailAsync(string email, CancellationToken ct = default) =>
        contexto.Usuarios.FirstOrDefaultAsync(u => u.Email == email, ct);

    public Task<bool> EmailEmUsoAsync(string email, Guid? ignorarUsuarioId, CancellationToken ct = default) =>
        contexto.Usuarios.AnyAsync(u => u.Email == email && u.Id != ignorarUsuarioId, ct);

    /// <summary>O documento está criptografado no banco: a comparação é feita pelo hash.</summary>
    public Task<bool> DocumentoEmUsoAsync(string documento, Guid? ignorarUsuarioId, CancellationToken ct = default)
    {
        var hash = protetor.Hash(documento);
        if (hash is null)
            return Task.FromResult(false);

        return contexto.Usuarios.AnyAsync(
            u => EF.Property<string>(u, UsuarioConfiguracao.DocumentoHash) == hash && u.Id != ignorarUsuarioId, ct);
    }

    public Task<ResultadoPaginado<Usuario>> ListarAsync(FiltroUsuarios filtro, Paginacao paginacao, CancellationToken ct = default)
    {
        var consulta = contexto.Usuarios.AsNoTracking();
        if (filtro.Perfil is { } perfil)
            consulta = consulta.Where(u => u.Perfil == perfil);
        if (filtro.Ativo is { } ativo)
            consulta = consulta.Where(u => u.Ativo == ativo);

        return consulta.OrderBy(u => u.Nome).PaginarAsync(paginacao, ct);
    }

    public void Adicionar(Usuario usuario) => contexto.Usuarios.Add(usuario);
}

internal sealed class OrganizacaoRepositorio(SemeieDbContext contexto, IProtetorDados protetor) : IOrganizacaoRepositorio
{
    public Task<Organizacao?> ObterPorIdAsync(Guid id, CancellationToken ct = default) =>
        contexto.Organizacoes.FirstOrDefaultAsync(o => o.Id == id, ct);

    public Task<Organizacao?> ObterPorResponsavelAsync(Guid usuarioId, CancellationToken ct = default) =>
        contexto.Organizacoes.FirstOrDefaultAsync(o => o.UsuarioResponsavelId == usuarioId, ct);

    /// <summary>O CNPJ está criptografado no banco: a comparação é feita pelo hash.</summary>
    public Task<bool> CnpjEmUsoAsync(string cnpj, Guid? ignorarOrganizacaoId, CancellationToken ct = default)
    {
        var hash = protetor.Hash(cnpj);
        if (hash is null)
            return Task.FromResult(false);

        return contexto.Organizacoes.AnyAsync(
            o => EF.Property<string>(o, OrganizacaoConfiguracao.CnpjHash) == hash && o.Id != ignorarOrganizacaoId, ct);
    }

    public Task<ResultadoPaginado<Organizacao>> ListarAsync(
        FiltroOrganizacoes filtro, Paginacao paginacao, CancellationToken ct = default)
    {
        var consulta = contexto.Organizacoes.AsNoTracking();
        if (filtro.Status is { } status)
            consulta = consulta.Where(o => o.Status == status);
        if (!string.IsNullOrWhiteSpace(filtro.Cidade))
        {
            var cidade = filtro.Cidade.Trim().ToLower();
            consulta = consulta.Where(o => o.Cidade.ToLower() == cidade);
        }
        if (filtro.Categoria is { } categoria)
            consulta = consulta.Where(o => o.CategoriasAceitas.Contains(categoria));

        return consulta.OrderBy(o => o.Nome).PaginarAsync(paginacao, ct);
    }

    public async Task<IReadOnlyDictionary<Guid, string>> ObterNomesAsync(
        IReadOnlyCollection<Guid> ids, CancellationToken ct = default)
    {
        if (ids.Count == 0)
            return new Dictionary<Guid, string>();

        return await contexto.Organizacoes.AsNoTracking()
            .Where(o => ids.Contains(o.Id))
            .ToDictionaryAsync(o => o.Id, o => o.Nome, ct);
    }

    public void Adicionar(Organizacao organizacao) => contexto.Organizacoes.Add(organizacao);
}

internal sealed class DoacaoRepositorio(SemeieDbContext contexto) : IDoacaoRepositorio
{
    public Task<Doacao?> ObterPorIdAsync(Guid id, CancellationToken ct = default) =>
        contexto.Doacoes.FirstOrDefaultAsync(d => d.Id == id, ct);

    public Task<ResultadoPaginado<Doacao>> ListarAsync(FiltroDoacoes filtro, Paginacao paginacao, CancellationToken ct = default)
    {
        var consulta = contexto.Doacoes.AsNoTracking();
        if (filtro.DoadorId is { } doadorId)
            consulta = consulta.Where(d => d.DoadorId == doadorId);
        if (filtro.OrganizacaoId is { } organizacaoId)
            consulta = consulta.Where(d => d.OrganizacaoId == organizacaoId);
        if (filtro.Status is { } status)
            consulta = consulta.Where(d => d.Status == status);

        return consulta.OrderByDescending(d => d.CriadoEm).PaginarAsync(paginacao, ct);
    }

    public async Task<IReadOnlyList<Doacao>> ListarDirecionadasAntesDeAsync(DateTime limite, CancellationToken ct = default) =>
        await contexto.Doacoes
            .Where(d => d.Status == StatusDoacao.Cadastrada && d.OrganizacaoId != null && d.DirecionadaEm <= limite)
            .ToListAsync(ct);

    public void Adicionar(Doacao doacao) => contexto.Doacoes.Add(doacao);
}

internal sealed class CampanhaRepositorio(SemeieDbContext contexto) : ICampanhaRepositorio
{
    public Task<Campanha?> ObterPorIdAsync(Guid id, CancellationToken ct = default) =>
        contexto.Campanhas.FirstOrDefaultAsync(c => c.Id == id, ct);

    public Task<ResultadoPaginado<Campanha>> ListarAsync(FiltroCampanhas filtro, Paginacao paginacao, CancellationToken ct = default)
    {
        var consulta = contexto.Campanhas.AsNoTracking();
        if (filtro.Status is { } status)
            consulta = consulta.Where(c => c.Status == status);
        if (filtro.OrganizacaoId is { } organizacaoId)
            consulta = consulta.Where(c => c.OrganizacaoId == organizacaoId);
        if (filtro.Categoria is { } categoria)
            consulta = consulta.Where(c => c.Categoria == categoria);
        if (!string.IsNullOrWhiteSpace(filtro.Cidade))
        {
            var cidade = filtro.Cidade.Trim().ToLower();
            consulta = consulta.Where(c => c.Cidade.ToLower() == cidade);
        }
        if (filtro.AbertasEm is { } dia)
            consulta = consulta.Where(c => c.DataTermino >= dia);

        return consulta.OrderBy(c => c.DataTermino).ThenBy(c => c.Titulo).PaginarAsync(paginacao, ct);
    }

    public async Task<IReadOnlyList<Campanha>> ListarAtivasVencidasAsync(DateOnly hoje, CancellationToken ct = default) =>
        await contexto.Campanhas
            .Where(c => c.Status == StatusCampanha.Ativa && c.DataTermino < hoje)
            .ToListAsync(ct);

    public void Adicionar(Campanha campanha) => contexto.Campanhas.Add(campanha);
}

internal sealed class TokenAtualizacaoRepositorio(SemeieDbContext contexto) : ITokenAtualizacaoRepositorio
{
    public Task<TokenAtualizacao?> ObterPorHashAsync(string hash, CancellationToken ct = default) =>
        contexto.TokensAtualizacao.FirstOrDefaultAsync(t => t.Hash == hash, ct);

    public async Task<IReadOnlyList<TokenAtualizacao>> ListarAtivosDoUsuarioAsync(
        Guid usuarioId, DateTime agora, CancellationToken ct = default) =>
        await contexto.TokensAtualizacao
            .Where(t => t.UsuarioId == usuarioId && t.RevogadoEm == null && t.ExpiraEm > agora)
            .ToListAsync(ct);

    public void Adicionar(TokenAtualizacao token) => contexto.TokensAtualizacao.Add(token);
}

internal sealed class NotificacaoRepositorio(SemeieDbContext contexto) : INotificacaoRepositorio
{
    public Task<Notificacao?> ObterPorIdAsync(Guid id, CancellationToken ct = default) =>
        contexto.Notificacoes.FirstOrDefaultAsync(n => n.Id == id, ct);

    public Task<ResultadoPaginado<Notificacao>> ListarAsync(
        Guid usuarioId, bool apenasNaoLidas, Paginacao paginacao, CancellationToken ct = default)
    {
        var consulta = contexto.Notificacoes.AsNoTracking().Where(n => n.UsuarioId == usuarioId);
        if (apenasNaoLidas)
            consulta = consulta.Where(n => !n.Lida);

        return consulta.OrderByDescending(n => n.CriadoEm).PaginarAsync(paginacao, ct);
    }

    public void Adicionar(Notificacao notificacao) => contexto.Notificacoes.Add(notificacao);
}
