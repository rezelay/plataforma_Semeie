using Microsoft.AspNetCore.Mvc;
using Semeie.Api.Erros;
using Semeie.Application.Comum;
using Semeie.Domain.Enums;
using Semeie.Infrastructure.Seguranca;

namespace Semeie.Api.Controllers;

/// <summary>Base dos controllers: só recebe a requisição, chama o caso de uso e devolve a resposta.</summary>
[ApiController]
[Produces("application/json")]
[ProducesResponseType(typeof(RespostaErro), StatusCodes.Status500InternalServerError)]
public abstract class ApiControllerBase : ControllerBase
{
    /// <summary>Usuário identificado pelo token JWT.</summary>
    protected UsuarioAutenticado UsuarioAtual => new(
        Guid.Parse(User.FindFirst(OpcoesJwt.ClaimId)!.Value),
        Enum.Parse<PerfilUsuario>(User.FindFirst(OpcoesJwt.ClaimPerfil)!.Value));

    protected Guid UsuarioId => UsuarioAtual.Id;
}

/// <summary>Nomes dos perfis usados em [Authorize(Roles = ...)].</summary>
public static class Perfis
{
    public const string Doador = nameof(PerfilUsuario.Doador);
    public const string Organizacao = nameof(PerfilUsuario.Organizacao);
    public const string Administrador = nameof(PerfilUsuario.Administrador);
    public const string DoadorOuOrganizacao = Doador + "," + Organizacao;
}
