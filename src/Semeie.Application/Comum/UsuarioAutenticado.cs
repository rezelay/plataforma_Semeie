using Semeie.Domain.Enums;

namespace Semeie.Application.Comum;

/// <summary>Identidade de quem faz a requisição, lida do token JWT.</summary>
public sealed record UsuarioAutenticado(Guid Id, PerfilUsuario Perfil);
