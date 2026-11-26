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

/// <summary>RF02: emissão do token JWT.</summary>
public interface IGeradorToken
{
    TokenGerado Gerar(Usuario usuario);
}

public sealed record TokenGerado(string Token, DateTime ExpiraEm);

/// <summary>Confirma em uma única transação as alterações feitas pelos repositórios.</summary>
public interface IUnidadeDeTrabalho
{
    Task SalvarAsync(CancellationToken ct = default);
}
