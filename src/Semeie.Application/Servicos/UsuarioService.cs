using Semeie.Application.Comum;
using Semeie.Application.Dtos;
using Semeie.Application.Interfaces;
using Semeie.Domain.Entidades;
using Semeie.Domain.Enums;
using Semeie.Domain.Excecoes;

namespace Semeie.Application.Servicos;

/// <summary>RF04 e RF05: manutenção da conta pelo próprio usuário e pelo administrador.</summary>
public sealed class UsuarioService(
    IUsuarioRepositorio usuarios,
    IOrganizacaoRepositorio organizacoes,
    VerificadorUnicidade unicidade,
    IHashSenha hashSenha,
    ITokenAtualizacaoRepositorio tokensAtualizacao,
    IUnidadeDeTrabalho unidadeDeTrabalho,
    IRelogio relogio)
{
    public async Task<UsuarioResponse> ObterAsync(Guid id, CancellationToken ct) =>
        (await ObterUsuarioAsync(id, ct)).ParaResposta();

    public async Task<ResultadoPaginado<UsuarioResponse>> ListarAsync(ConsultaUsuarios consulta, CancellationToken ct)
    {
        var resultado = await usuarios.ListarAsync(
            new FiltroUsuarios(consulta.Perfil, consulta.Ativo), consulta.ParaPaginacao(), ct);
        return resultado.Mapear(u => u.ParaResposta());
    }

    public async Task<UsuarioResponse> AtualizarAsync(Guid id, AtualizarUsuarioRequest requisicao, CancellationToken ct)
    {
        var usuario = await ObterUsuarioAsync(id, ct);
        await unicidade.GarantirEmailDisponivelAsync(Usuario.NormalizarEmail(requisicao.Email), id, ct);

        usuario.AtualizarDados(requisicao.Nome, requisicao.Email, requisicao.Cidade);
        await unidadeDeTrabalho.SalvarAsync(ct);
        return usuario.ParaResposta();
    }

    public async Task AlterarSenhaAsync(Guid id, AlterarSenhaRequest requisicao, CancellationToken ct)
    {
        var usuario = await ObterUsuarioAsync(id, ct);
        if (!hashSenha.Verificar(requisicao.SenhaAtual, usuario.SenhaHash))
            throw new ValidacaoException("senhaAtual", "A senha atual está incorreta.");
        PoliticaSenha.Validar(requisicao.NovaSenha, "novaSenha");

        usuario.AlterarSenha(hashSenha.Gerar(requisicao.NovaSenha));
        await unidadeDeTrabalho.SalvarAsync(ct);
    }

    /// <summary>
    /// Desativa a conta (os dados pessoais são anonimizados) e revoga as sessões abertas: o token de acesso
    /// ainda vale até expirar (15 min por padrão), mas não pode mais ser renovado. A organização do responsável também é desativada.
    /// </summary>
    public async Task DesativarAsync(Guid id, CancellationToken ct)
    {
        var usuario = await ObterUsuarioAsync(id, ct);
        usuario.Desativar();

        foreach (var token in await tokensAtualizacao.ListarAtivosDoUsuarioAsync(id, relogio.Agora, ct))
            token.Revogar(relogio.Agora);

        if (usuario.Perfil == PerfilUsuario.Organizacao)
        {
            var organizacao = await organizacoes.ObterPorResponsavelAsync(id, ct);
            if (organizacao is { Status: not StatusOrganizacao.Desativada })
                organizacao.Desativar();
        }

        await unidadeDeTrabalho.SalvarAsync(ct);
    }

    private Task<Usuario> ObterUsuarioAsync(Guid id, CancellationToken ct) =>
        usuarios.ObterPorIdAsync(id, ct).OuNaoEncontrado("Usuário não encontrado.");
}
