namespace Semeie.Domain.Excecoes;

/// <summary>Base das exceções de negócio. Cada subtipo corresponde a um código HTTP na API.</summary>
public abstract class DominioException(string mensagem) : Exception(mensagem);

/// <summary>Dado de entrada inválido (HTTP 400).</summary>
public sealed class ValidacaoException(string campo, string mensagem) : DominioException(mensagem)
{
    public string Campo { get; } = campo;
}

/// <summary>Operação incompatível com o estado atual do recurso (HTTP 409).</summary>
public sealed class ConflitoException(string mensagem) : DominioException(mensagem);

/// <summary>O usuário não tem permissão para a operação (HTTP 403).</summary>
public sealed class AcessoNegadoException(string mensagem) : DominioException(mensagem);

/// <summary>Recurso inexistente (HTTP 404).</summary>
public sealed class NaoEncontradoException(string mensagem) : DominioException(mensagem);
