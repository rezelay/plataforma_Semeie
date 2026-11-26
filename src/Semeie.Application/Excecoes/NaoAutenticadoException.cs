namespace Semeie.Application.Excecoes;

/// <summary>Credenciais inválidas ou conta inativa (HTTP 401).</summary>
public sealed class NaoAutenticadoException(string mensagem) : Exception(mensagem);
