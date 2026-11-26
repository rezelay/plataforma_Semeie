using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Semeie.Application.Interfaces;
using Semeie.Infrastructure.Persistencia;
using Semeie.Infrastructure.Repositorios;
using Semeie.Infrastructure.Seed;
using Semeie.Infrastructure.Seguranca;

namespace Semeie.Infrastructure;

public static class DependencyInjection
{
    /// <summary>Registra banco, repositórios e serviços técnicos (hash, token, relógio).</summary>
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        var conexao = configuration.GetConnectionString("Semeie")
            ?? throw new InvalidOperationException("Defina a variável ConnectionStrings__Semeie.");

        services.AddDbContext<SemeieDbContext>(options =>
            options.UseNpgsql(conexao, npgsql => npgsql.EnableRetryOnFailure(5)));
        services.AddScoped<IUnidadeDeTrabalho>(sp => sp.GetRequiredService<SemeieDbContext>());

        services.AddScoped<IUsuarioRepositorio, UsuarioRepositorio>();
        services.AddScoped<IOrganizacaoRepositorio, OrganizacaoRepositorio>();
        services.AddScoped<IDoacaoRepositorio, DoacaoRepositorio>();
        services.AddScoped<ICampanhaRepositorio, CampanhaRepositorio>();
        services.AddScoped<INotificacaoRepositorio, NotificacaoRepositorio>();
        services.AddScoped<IConsultaImpacto, ConsultaImpacto>();

        services.Configure<OpcoesJwt>(configuration.GetSection(OpcoesJwt.Secao));
        services.Configure<OpcoesSeed>(configuration.GetSection(OpcoesSeed.Secao));
        services.AddSingleton<IHashSenha, HashSenhaBCrypt>();
        services.AddSingleton<IGeradorToken, GeradorTokenJwt>();
        services.AddSingleton<IRelogio, RelogioSistema>();
        services.AddScoped<SemeadorDados>();

        return services;
    }

    /// <summary>Aplica as migrations pendentes e executa a carga inicial.</summary>
    public static async Task InicializarBancoAsync(this IServiceProvider provider, CancellationToken ct = default)
    {
        await using var escopo = provider.CreateAsyncScope();
        var contexto = escopo.ServiceProvider.GetRequiredService<SemeieDbContext>();

        if (contexto.Database.IsRelational())
            await contexto.Database.MigrateAsync(ct);
        else
            await contexto.Database.EnsureCreatedAsync(ct);

        await escopo.ServiceProvider.GetRequiredService<SemeadorDados>().SemearAsync(ct);
    }
}
