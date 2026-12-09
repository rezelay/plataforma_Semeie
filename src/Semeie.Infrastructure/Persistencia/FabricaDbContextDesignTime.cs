using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Microsoft.Extensions.Options;
using Semeie.Infrastructure.Seguranca;

namespace Semeie.Infrastructure.Persistencia;

/// <summary>Usada apenas pela ferramenta dotnet-ef para gerar migrations.</summary>
public sealed class FabricaDbContextDesignTime : IDesignTimeDbContextFactory<SemeieDbContext>
{
    public SemeieDbContext CreateDbContext(string[] args)
    {
        var conexao = Environment.GetEnvironmentVariable("ConnectionStrings__Semeie")
            ?? "Host=localhost;Port=5432;Database=semeie;Username=semeie;Password=semeie";
        var options = new DbContextOptionsBuilder<SemeieDbContext>().UseNpgsql(conexao).Options;

        // A chave só importa para gravar dados; para gerar migrations qualquer valor com 32+ caracteres serve.
        var chave = Environment.GetEnvironmentVariable("Lgpd__ChaveCriptografia")
            ?? "chave-usada-somente-para-gerar-migrations";
        var protetor = new ProtetorDadosAesGcm(Options.Create(new OpcoesLgpd { ChaveCriptografia = chave }));
        return new SemeieDbContext(options, protetor);
    }
}
