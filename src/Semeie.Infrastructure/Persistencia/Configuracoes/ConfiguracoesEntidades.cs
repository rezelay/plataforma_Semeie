using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Semeie.Domain.Entidades;

namespace Semeie.Infrastructure.Persistencia.Configuracoes;

internal sealed class UsuarioConfiguracao : IEntityTypeConfiguration<Usuario>
{
    public const string DocumentoHash = "DocumentoHash";

    public void Configure(EntityTypeBuilder<Usuario> builder)
    {
        builder.ToTable("usuarios");
        builder.HasKey(u => u.Id);
        builder.Property(u => u.Nome).HasMaxLength(150).IsRequired();
        builder.Property(u => u.Email).HasMaxLength(150).IsRequired();
        builder.Property(u => u.SenhaHash).HasMaxLength(100).IsRequired();
        // LGPD: o documento é gravado criptografado (conversor definido no DbContext). A unicidade (RN12) usa o
        // hash em DocumentoHash, preenchido pelo DbContext. Anonimizado = hash nulo, e vários nulos não conflitam.
        builder.Property(u => u.Documento).HasMaxLength(100).IsRequired();
        builder.Property<string?>(DocumentoHash).HasMaxLength(64);
        builder.Property(u => u.Cidade).HasMaxLength(100).IsRequired();

        builder.HasIndex(u => u.Email).IsUnique();
        builder.HasIndex(DocumentoHash).IsUnique();
    }
}

internal sealed class OrganizacaoConfiguracao : IEntityTypeConfiguration<Organizacao>
{
    public const string CnpjHash = "CnpjHash";

    public void Configure(EntityTypeBuilder<Organizacao> builder)
    {
        builder.ToTable("organizacoes");
        builder.HasKey(o => o.Id);
        builder.Property(o => o.Nome).HasMaxLength(150).IsRequired();
        builder.Property(o => o.Cnpj).HasMaxLength(100).IsRequired();
        builder.Property<string?>(CnpjHash).HasMaxLength(64);
        builder.Property(o => o.Endereco).HasMaxLength(300).IsRequired();
        builder.Property(o => o.Cidade).HasMaxLength(100).IsRequired();
        builder.Property(o => o.Contato).HasMaxLength(150).IsRequired();
        builder.Property(o => o.MotivoReprovacao).HasMaxLength(500);
        builder.PrimitiveCollection(o => o.CategoriasAceitas).IsRequired();
        builder.Ignore(o => o.EstaVerificada);

        builder.HasIndex(CnpjHash).IsUnique();
        builder.HasIndex(o => o.UsuarioResponsavelId).IsUnique();
        builder.HasIndex(o => new { o.Status, o.Cidade });

        builder.HasOne<Usuario>().WithOne()
            .HasForeignKey<Organizacao>(o => o.UsuarioResponsavelId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

internal sealed class DoacaoConfiguracao : IEntityTypeConfiguration<Doacao>
{
    public void Configure(EntityTypeBuilder<Doacao> builder)
    {
        builder.ToTable("doacoes");
        builder.HasKey(d => d.Id);
        builder.Property(d => d.Descricao).HasMaxLength(500).IsRequired();
        builder.Property(d => d.EnderecoColeta).HasMaxLength(300).IsRequired();
        builder.Property(d => d.MotivoRecusa).HasMaxLength(500);
        builder.Property(d => d.MotivoCancelamento).HasMaxLength(500);
        builder.Property(d => d.Versao).IsConcurrencyToken();

        builder.HasIndex(d => new { d.DoadorId, d.Status });
        builder.HasIndex(d => new { d.OrganizacaoId, d.Status });

        builder.HasOne<Usuario>().WithMany().HasForeignKey(d => d.DoadorId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<Organizacao>().WithMany().HasForeignKey(d => d.OrganizacaoId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<Campanha>().WithMany().HasForeignKey(d => d.CampanhaId).OnDelete(DeleteBehavior.Restrict);
    }
}

internal sealed class CampanhaConfiguracao : IEntityTypeConfiguration<Campanha>
{
    public void Configure(EntityTypeBuilder<Campanha> builder)
    {
        builder.ToTable("campanhas");
        builder.HasKey(c => c.Id);
        builder.Property(c => c.Titulo).HasMaxLength(150).IsRequired();
        builder.Property(c => c.Descricao).HasMaxLength(1000).IsRequired();
        builder.Property(c => c.Cidade).HasMaxLength(100).IsRequired();
        builder.Property(c => c.MotivoCancelamento).HasMaxLength(500);
        builder.Ignore(c => c.PercentualAtingido);
        builder.Property(c => c.Versao).IsConcurrencyToken();

        builder.HasIndex(c => new { c.Status, c.DataTermino });

        builder.HasOne<Organizacao>().WithMany().HasForeignKey(c => c.OrganizacaoId).OnDelete(DeleteBehavior.Restrict);
    }
}

internal sealed class TokenAtualizacaoConfiguracao : IEntityTypeConfiguration<TokenAtualizacao>
{
    public void Configure(EntityTypeBuilder<TokenAtualizacao> builder)
    {
        builder.ToTable("tokens_atualizacao");
        builder.HasKey(t => t.Id);
        builder.Property(t => t.Hash).HasMaxLength(64).IsRequired();

        builder.HasIndex(t => t.Hash).IsUnique();
        builder.HasIndex(t => t.UsuarioId);

        builder.HasOne<Usuario>().WithMany().HasForeignKey(t => t.UsuarioId).OnDelete(DeleteBehavior.Cascade);
    }
}

internal sealed class NotificacaoConfiguracao : IEntityTypeConfiguration<Notificacao>
{
    public void Configure(EntityTypeBuilder<Notificacao> builder)
    {
        builder.ToTable("notificacoes");
        builder.HasKey(n => n.Id);
        builder.Property(n => n.Mensagem).HasMaxLength(500).IsRequired();

        builder.HasIndex(n => new { n.UsuarioId, n.Lida });

        builder.HasOne<Usuario>().WithMany().HasForeignKey(n => n.UsuarioId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<Doacao>().WithMany().HasForeignKey(n => n.DoacaoId).OnDelete(DeleteBehavior.Restrict);
    }
}
