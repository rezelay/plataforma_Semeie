using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace Semeie.Infrastructure.Persistencia;

/// <summary>Usada apenas pela ferramenta dotnet-ef para gerar migrations.</summary>
public sealed class FabricaDbContextDesignTime : IDesignTimeDbContextFactory<SemeieDbContext>
{
    public SemeieDbContext CreateDbContext(string[] args)
    {
        var conexao = Environment.GetEnvironmentVariable("ConnectionStrings__Semeie")
            ?? "Host=localhost;Port=5432;Database=semeie;Username=semeie;Password=semeie";
        var options = new DbContextOptionsBuilder<SemeieDbContext>().UseNpgsql(conexao).Options;
        return new SemeieDbContext(options);
    }
}
