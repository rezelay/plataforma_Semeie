using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using Semeie.Application.Interfaces;
using Semeie.Domain.Comum;
using Semeie.Domain.Entidades;
using Semeie.Infrastructure.Persistencia.Configuracoes;
using Semeie.Infrastructure.Seguranca;

namespace Semeie.Infrastructure.Persistencia;

/// <summary>Contexto do EF Core. Também é a unidade de trabalho: um SaveChanges por caso de uso.</summary>
public sealed class SemeieDbContext(DbContextOptions<SemeieDbContext> options, IProtetorDados protetor)
    : DbContext(options), IUnidadeDeTrabalho
{
    public DbSet<Usuario> Usuarios => Set<Usuario>();
    public DbSet<Organizacao> Organizacoes => Set<Organizacao>();
    public DbSet<Doacao> Doacoes => Set<Doacao>();
    public DbSet<Campanha> Campanhas => Set<Campanha>();
    public DbSet<Notificacao> Notificacoes => Set<Notificacao>();
    public DbSet<TokenAtualizacao> TokensAtualizacao => Set<TokenAtualizacao>();

    public Task SalvarAsync(CancellationToken ct = default) => SaveChangesAsync(ct);

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(SemeieDbContext).Assembly);

        // LGPD: CPF e CNPJ são gravados criptografados. No código eles continuam em texto normal.
        // (variável local: o conversor fica no cache do modelo e não deve prender esta instância do contexto)
        var protecao = protetor;
        var conversor = new ValueConverter<string, string>(valor => protecao.Proteger(valor), valor => protecao.Revelar(valor));
        modelBuilder.Entity<Usuario>().Property(u => u.Documento).HasConversion(conversor);
        modelBuilder.Entity<Organizacao>().Property(o => o.Cnpj).HasConversion(conversor);
    }

    public override int SaveChanges(bool acceptAllChangesOnSuccess)
    {
        AplicarRegrasDePersistencia();
        return base.SaveChanges(acceptAllChangesOnSuccess);
    }

    public override Task<int> SaveChangesAsync(bool acceptAllChangesOnSuccess, CancellationToken cancellationToken = default)
    {
        AplicarRegrasDePersistencia();
        return base.SaveChangesAsync(acceptAllChangesOnSuccess, cancellationToken);
    }

    /// <summary>
    /// Antes de gravar: (1) incrementa a Versao de toda entidade versionada alterada, o que faz a gravação
    /// concorrente falhar em vez de perder dados; (2) mantém os hashes usados na unicidade de CPF/CNPJ.
    /// </summary>
    private void AplicarRegrasDePersistencia()
    {
        foreach (var entrada in ChangeTracker.Entries())
        {
            if (entrada is { Entity: EntidadeVersionada, State: EntityState.Modified })
            {
                var versao = entrada.Property(nameof(EntidadeVersionada.Versao));
                versao.CurrentValue = (int)versao.OriginalValue! + 1;
            }

            if (entrada.State is not (EntityState.Added or EntityState.Modified))
                continue;

            if (entrada.Entity is Usuario usuario)
                entrada.Property(UsuarioConfiguracao.DocumentoHash).CurrentValue = protetor.Hash(usuario.Documento);
            else if (entrada.Entity is Organizacao organizacao)
                entrada.Property(OrganizacaoConfiguracao.CnpjHash).CurrentValue = protetor.Hash(organizacao.Cnpj);
        }
    }

    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        configurationBuilder.Properties<decimal>().HavePrecision(12, 2);
        configurationBuilder.Properties<Enum>().HaveConversion<string>().HaveMaxLength(30);
    }
}
