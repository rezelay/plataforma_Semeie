using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Semeie.Application.Interfaces;
using Semeie.Domain.Enums;
using Semeie.Infrastructure.Persistencia;
using Semeie.Infrastructure.Persistencia.Configuracoes;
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
        services.AddScoped<ITokenAtualizacaoRepositorio, TokenAtualizacaoRepositorio>();
        services.AddScoped<IConsultaImpacto, ConsultaImpacto>();

        services.Configure<OpcoesJwt>(configuration.GetSection(OpcoesJwt.Secao));
        services.Configure<OpcoesSeed>(configuration.GetSection(OpcoesSeed.Secao));
        services.Configure<OpcoesLgpd>(configuration.GetSection(OpcoesLgpd.Secao));
        services.AddSingleton<IProtetorDados, ProtetorDadosAesGcm>();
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

        await ProtegerDadosLegadosAsync(contexto, ct);
        await escopo.ServiceProvider.GetRequiredService<SemeadorDados>().SemearAsync(ct);
    }

    /// <summary>
    /// LGPD: bancos criados antes da criptografia têm CPF/CNPJ em texto puro e sem hash. Aqui os registros ativos
    /// são regravados (agora criptografados e com hash) e os das contas já desativadas são anonimizados. Roda a cada
    /// inicialização, mas só encontra trabalho uma vez.
    /// </summary>
    private static async Task ProtegerDadosLegadosAsync(SemeieDbContext contexto, CancellationToken ct)
    {
        var usuarios = await contexto.Usuarios
            .Where(u => EF.Property<string>(u, UsuarioConfiguracao.DocumentoHash) == null)
            .ToListAsync(ct);
        foreach (var usuario in usuarios)
        {
            if (usuario.Ativo)
                contexto.Entry(usuario).Property(u => u.Documento).IsModified = true;
            else
                usuario.AnonimizarDados();
        }

        var organizacoes = await contexto.Organizacoes
            .Where(o => EF.Property<string>(o, OrganizacaoConfiguracao.CnpjHash) == null)
            .ToListAsync(ct);
        foreach (var organizacao in organizacoes)
        {
            if (organizacao.Status == StatusOrganizacao.Desativada)
                organizacao.AnonimizarDados();
            else
                contexto.Entry(organizacao).Property(o => o.Cnpj).IsModified = true;
        }

        await contexto.SaveChangesAsync(ct);
    }
}
