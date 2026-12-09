using Semeie.Domain.Entidades;

namespace Semeie.Application.Interfaces;

/// <summary>Fonte da data e hora atual (UTC). Permite controlar o tempo nos testes.</summary>
public interface IRelogio
{
    DateTime Agora { get; }
}

/// <summary>RNF02: geração e conferência de hash de senha.</summary>
public interface IHashSenha
{
    string Gerar(string senha);
    bool Verificar(string senha, string hash);
}

/// <summary>RF02: emissão do token JWT (curto) e do token de atualização (longo, revogável).</summary>
public interface IGeradorToken
{
    TokenGerado Gerar(Usuario usuario);

    /// <summary>Gera um token de atualização aleatório. Só o hash é guardado no banco.</summary>
    NovoTokenAtualizacao GerarAtualizacao();

    /// <summary>Hash (SHA-256) usado para localizar um token de atualização sem guardá-lo em texto puro.</summary>
    string CalcularHashAtualizacao(string valor);
}

public sealed record TokenGerado(string Token, DateTime ExpiraEm);

/// <param name="Valor">Valor enviado ao navegador (cookie HttpOnly). Nunca é gravado.</param>
/// <param name="Hash">Hash gravado no banco.</param>
public sealed record NovoTokenAtualizacao(string Valor, string Hash, DateTime ExpiraEm);

/// <summary>Confirma em uma única transação as alterações feitas pelos repositórios.</summary>
public interface IUnidadeDeTrabalho
{
    Task SalvarAsync(CancellationToken ct = default);
}
