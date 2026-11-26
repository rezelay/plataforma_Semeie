using Microsoft.Extensions.DependencyInjection;
using Semeie.Application.Servicos;

namespace Semeie.Application;

public static class DependencyInjection
{
    /// <summary>Registra os casos de uso da camada de aplicação.</summary>
    public static IServiceCollection AddApplication(this IServiceCollection services) => services
        .AddScoped<Notificador>()
        .AddScoped<VerificadorUnicidade>()
        .AddScoped<AutenticacaoService>()
        .AddScoped<UsuarioService>()
        .AddScoped<OrganizacaoService>()
        .AddScoped<DoacaoService>()
        .AddScoped<CampanhaService>()
        .AddScoped<NotificacaoService>()
        .AddScoped<PrazosService>();
}
