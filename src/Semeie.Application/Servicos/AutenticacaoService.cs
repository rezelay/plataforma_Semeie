using Semeie.Application.Comum;
using Semeie.Application.Dtos;
using Semeie.Application.Excecoes;
using Semeie.Application.Interfaces;
using Semeie.Domain.Entidades;
using Semeie.Domain.Enums;
using Semeie.Domain.Excecoes;

namespace Semeie.Application.Servicos;

/// <summary>RF01 e RF02: cadastro e login.</summary>
public sealed class AutenticacaoService(
    IUsuarioRepositorio usuarios,
    VerificadorUnicidade unicidade,
    IHashSenha hashSenha,
    IGeradorToken geradorToken,
    ITokenAtualizacaoRepositorio tokensAtualizacao,
    IUnidadeDeTrabalho unidadeDeTrabalho,
    IRelogio relogio)
{
    private const string CredenciaisInvalidas = "E-mail ou senha inválidos.";
    private const string SessaoInvalida = "Sessão inválida ou expirada. Entre novamente.";

    public async Task<UsuarioResponse> CadastrarAsync(CadastroUsuarioRequest requisicao, CancellationToken ct)
    {
        if (requisicao.Perfil == PerfilUsuario.Administrador)
            throw new ValidacaoException("perfil", "Não é possível se cadastrar como administrador.");
        PoliticaSenha.Validar(requisicao.Senha, "senha");

        var usuario = Usuario.Criar(requisicao.ParaDominio(), hashSenha.Gerar(requisicao.Senha), relogio.Agora);
        await unicidade.GarantirEmailDisponivelAsync(usuario.Email, null, ct);
        await unicidade.GarantirDocumentoDisponivelAsync(usuario.Documento, null, null, ct);

        usuarios.Adicionar(usuario);
        await unidadeDeTrabalho.SalvarAsync(ct);
        return usuario.ParaResposta();
    }

    /// <summary>A resposta de erro não indica qual campo está incorreto (CA03).</summary>
    public async Task<SessaoIniciada> LoginAsync(LoginRequest requisicao, CancellationToken ct)
    {
        var email = requisicao.Email.Trim().ToLowerInvariant();
        var usuario = await usuarios.ObterPorEmailAsync(email, ct);

        if (usuario is not { Ativo: true } || !hashSenha.Verificar(requisicao.Senha, usuario.SenhaHash))
            throw new NaoAutenticadoException(CredenciaisInvalidas);

        var token = geradorToken.Gerar(usuario);
        var atualizacao = geradorToken.GerarAtualizacao();
        tokensAtualizacao.Adicionar(TokenAtualizacao.Criar(usuario.Id, atualizacao.Hash, atualizacao.ExpiraEm, relogio.Agora));
        await unidadeDeTrabalho.SalvarAsync(ct);

        return new SessaoIniciada(
            new LoginResponse(token.Token, token.ExpiraEm, usuario.ParaResposta()),
            atualizacao.Valor,
            atualizacao.ExpiraEm);
    }

    /// <summary>
    /// Emite um novo token de acesso a partir do token de atualização (cookie). Se o token foi revogado
    /// (logout, conta desativada) ou expirou, a sessão acaba: no máximo o tempo de vida do token curto.
    /// </summary>
    public async Task<LoginResponse> RenovarAsync(string? tokenAtualizacao, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(tokenAtualizacao))
            throw new NaoAutenticadoException(SessaoInvalida);

        var armazenado = await tokensAtualizacao.ObterPorHashAsync(geradorToken.CalcularHashAtualizacao(tokenAtualizacao), ct);
        if (armazenado is null || !armazenado.EstaAtivo(relogio.Agora))
            throw new NaoAutenticadoException(SessaoInvalida);

        var usuario = await usuarios.ObterPorIdAsync(armazenado.UsuarioId, ct);
        if (usuario is not { Ativo: true })
        {
            armazenado.Revogar(relogio.Agora);
            await unidadeDeTrabalho.SalvarAsync(ct);
            throw new NaoAutenticadoException(SessaoInvalida);
        }

        var token = geradorToken.Gerar(usuario);
        return new LoginResponse(token.Token, token.ExpiraEm, usuario.ParaResposta());
    }

    /// <summary>Encerra a sessão revogando o token de atualização. Silencioso se o token não existir.</summary>
    public async Task SairAsync(string? tokenAtualizacao, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(tokenAtualizacao))
            return;

        var armazenado = await tokensAtualizacao.ObterPorHashAsync(geradorToken.CalcularHashAtualizacao(tokenAtualizacao), ct);
        if (armazenado is null)
            return;

        armazenado.Revogar(relogio.Agora);
        await unidadeDeTrabalho.SalvarAsync(ct);
    }
}

/// <summary>Resultado do login: o corpo da resposta e o token de atualização, que vai para o cookie HttpOnly.</summary>
public sealed record SessaoIniciada(LoginResponse Resposta, string TokenAtualizacao, DateTime TokenAtualizacaoExpiraEm);
