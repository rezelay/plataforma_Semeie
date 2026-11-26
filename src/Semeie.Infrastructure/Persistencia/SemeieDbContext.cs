using Microsoft.EntityFrameworkCore;
using Semeie.Application.Interfaces;
using Semeie.Domain.Entidades;

namespace Semeie.Infrastructure.Persistencia;

/// <summary>Contexto do EF Core. Também é a unidade de trabalho: um SaveChanges por caso de uso.</summary>
public sealed class SemeieDbContext(DbContextOptions<SemeieDbContext> options) : DbContext(options), IUnidadeDeTrabalho
{
    public DbSet<Usuario> Usuarios => Set<Usuario>();
    public DbSet<Organizacao> Organizacoes => Set<Organizacao>();
    public DbSet<Doacao> Doacoes => Set<Doacao>();
    public DbSet<Campanha> Campanhas => Set<Campanha>();
    public DbSet<Notificacao> Notificacoes => Set<Notificacao>();

    public Task SalvarAsync(CancellationToken ct = default) => SaveChangesAsync(ct);

    protected override void OnModelCreating(ModelBuilder modelBuilder) =>
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(SemeieDbContext).Assembly);

    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        configurationBuilder.Properties<decimal>().HavePrecision(12, 2);
        configurationBuilder.Properties<Enum>().HaveConversion<string>().HaveMaxLength(30);
    }
}
