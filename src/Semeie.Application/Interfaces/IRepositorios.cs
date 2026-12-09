using Semeie.Application.Comum;
using Semeie.Domain.Entidades;
using Semeie.Domain.Enums;

namespace Semeie.Application.Interfaces;

public interface IUsuarioRepositorio
{
    Task<Usuario?> ObterPorIdAsync(Guid id, CancellationToken ct = default);
    Task<Usuario?> ObterPorEmailAsync(string email, CancellationToken ct = default);
    Task<bool> EmailEmUsoAsync(string email, Guid? ignorarUsuarioId, CancellationToken ct = default);
    Task<bool> DocumentoEmUsoAsync(string documento, Guid? ignorarUsuarioId, CancellationToken ct = default);
    Task<ResultadoPaginado<Usuario>> ListarAsync(FiltroUsuarios filtro, Paginacao paginacao, CancellationToken ct = default);
    void Adicionar(Usuario usuario);
}

public interface IOrganizacaoRepositorio
{
    Task<Organizacao?> ObterPorIdAsync(Guid id, CancellationToken ct = default);
    Task<Organizacao?> ObterPorResponsavelAsync(Guid usuarioId, CancellationToken ct = default);
    Task<bool> CnpjEmUsoAsync(string cnpj, Guid? ignorarOrganizacaoId, CancellationToken ct = default);
    Task<ResultadoPaginado<Organizacao>> ListarAsync(FiltroOrganizacoes filtro, Paginacao paginacao, CancellationToken ct = default);

    /// <summary>Nomes das organizações informadas, por id (usado para exibir a responsável por cada campanha).</summary>
    Task<IReadOnlyDictionary<Guid, string>> ObterNomesAsync(IReadOnlyCollection<Guid> ids, CancellationToken ct = default);
    void Adicionar(Organizacao organizacao);
}

public interface IDoacaoRepositorio
{
    Task<Doacao?> ObterPorIdAsync(Guid id, CancellationToken ct = default);
    Task<ResultadoPaginado<Doacao>> ListarAsync(FiltroDoacoes filtro, Paginacao paginacao, CancellationToken ct = default);
    Task<IReadOnlyList<Doacao>> ListarDirecionadasAntesDeAsync(DateTime limite, CancellationToken ct = default);
    void Adicionar(Doacao doacao);
}

public interface ICampanhaRepositorio
{
    Task<Campanha?> ObterPorIdAsync(Guid id, CancellationToken ct = default);
    Task<ResultadoPaginado<Campanha>> ListarAsync(FiltroCampanhas filtro, Paginacao paginacao, CancellationToken ct = default);
    Task<IReadOnlyList<Campanha>> ListarAtivasVencidasAsync(DateOnly hoje, CancellationToken ct = default);
    void Adicionar(Campanha campanha);
}

public interface INotificacaoRepositorio
{
    Task<Notificacao?> ObterPorIdAsync(Guid id, CancellationToken ct = default);
    Task<ResultadoPaginado<Notificacao>> ListarAsync(Guid usuarioId, bool apenasNaoLidas, Paginacao paginacao, CancellationToken ct = default);
    void Adicionar(Notificacao notificacao);
}

public interface ITokenAtualizacaoRepositorio
{
    Task<TokenAtualizacao?> ObterPorHashAsync(string hash, CancellationToken ct = default);
    Task<IReadOnlyList<TokenAtualizacao>> ListarAtivosDoUsuarioAsync(Guid usuarioId, DateTime agora, CancellationToken ct = default);
    void Adicionar(TokenAtualizacao token);
}

public sealed record FiltroUsuarios(PerfilUsuario? Perfil = null, bool? Ativo = null);

public sealed record FiltroOrganizacoes(
    StatusOrganizacao? Status = null,
    string? Cidade = null,
    CategoriaAlimento? Categoria = null);

public sealed record FiltroDoacoes(
    Guid? DoadorId = null,
    Guid? OrganizacaoId = null,
    StatusDoacao? Status = null);

/// <summary>AbertasEm: quando informado, devolve só campanhas com término a partir dessa data.</summary>
public sealed record FiltroCampanhas(
    StatusCampanha? Status = null,
    Guid? OrganizacaoId = null,
    CategoriaAlimento? Categoria = null,
    string? Cidade = null,
    DateOnly? AbertasEm = null);

/// <summary>RF26: consulta de leitura dos indicadores de impacto.</summary>
public interface IConsultaImpacto
{
    Task<Dtos.IndicadoresImpactoResponse> ObterAsync(CancellationToken ct = default);
}
