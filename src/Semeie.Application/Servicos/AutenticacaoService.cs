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
    IUnidadeDeTrabalho unidadeDeTrabalho,
    IRelogio relogio)
{
    private const string CredenciaisInvalidas = "E-mail ou senha inválidos.";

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
    public async Task<LoginResponse> LoginAsync(LoginRequest requisicao, CancellationToken ct)
    {
        var email = requisicao.Email.Trim().ToLowerInvariant();
        var usuario = await usuarios.ObterPorEmailAsync(email, ct);

        if (usuario is not { Ativo: true } || !hashSenha.Verificar(requisicao.Senha, usuario.SenhaHash))
            throw new NaoAutenticadoException(CredenciaisInvalidas);

        var token = geradorToken.Gerar(usuario);
        return new LoginResponse(token.Token, token.ExpiraEm, usuario.ParaResposta());
    }
}
