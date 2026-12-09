using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using Semeie.Infrastructure.Persistencia;

namespace Semeie.Tests.Suporte;

/// <summary>Sobe a API em memória, trocando o PostgreSQL por um banco InMemory isolado por fábrica.</summary>
public sealed class ApiFactory : WebApplicationFactory<Program>
{
    public const string ChaveJwt = "chave-de-teste-com-mais-de-32-caracteres-123456";
    public const string ChaveLgpd = "chave-lgpd-de-teste-com-mais-de-32-caracteres-123";
    public const string AdminEmail = "admin@teste.org";
    public const string AdminSenha = "Admin12345";

    private readonly string _nomeBanco = $"semeie-testes-{Guid.NewGuid()}";

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("ConnectionStrings:Semeie", "Host=nao-usado");
        builder.UseSetting("Jwt:Chave", ChaveJwt);
        builder.UseSetting("Lgpd:ChaveCriptografia", ChaveLgpd);
        builder.UseSetting("Seed:AdminEmail", AdminEmail);
        builder.UseSetting("Seed:AdminSenha", AdminSenha);
        builder.UseSetting("Seed:DadosExemplo", "false");
        builder.UseSetting("Prazos:Habilitado", "false");

        builder.ConfigureTestServices(services =>
        {
            var registrosDoBanco = services
                .Where(s => s.ServiceType == typeof(DbContextOptions<SemeieDbContext>)
                         || s.ServiceType == typeof(IDbContextOptionsConfiguration<SemeieDbContext>))
                .ToList();
            foreach (var registro in registrosDoBanco)
                services.Remove(registro);

            services.AddDbContext<SemeieDbContext>(options => options.UseInMemoryDatabase(_nomeBanco));
        });
    }

    public T ConsultarBanco<T>(Func<SemeieDbContext, T> consulta)
    {
        using var escopo = Services.CreateScope();
        return consulta(escopo.ServiceProvider.GetRequiredService<SemeieDbContext>());
    }
}
