using Semeie.Domain.Comum;
using Semeie.Domain.Entidades;
using Semeie.Domain.Enums;
using Semeie.Domain.Excecoes;

namespace Semeie.Tests.Dominio;

public sealed class CampanhaEOrganizacaoTests
{
    private static readonly DateTime Agora = new(2026, 11, 23, 12, 0, 0, DateTimeKind.Utc);

    private static Campanha NovaCampanha(decimal meta = 10) => Campanha.Criar(Guid.NewGuid(), new DadosCampanha(
        "Natal", "Cestas", CategoriaAlimento.CestaBasica, meta, UnidadeMedida.Cestas, "Brasília",
        DateOnly.FromDateTime(Agora).AddDays(10)), Agora);

    [Fact(DisplayName = "RN11: campanha é encerrada ao atingir 100% da meta")]
    public void Rn11_EncerraAoAtingirMeta()
    {
        var campanha = NovaCampanha(meta: 10);
        campanha.RegistrarEntrega(4);
        Assert.Equal(StatusCampanha.Ativa, campanha.Status);
        Assert.Equal(40, campanha.PercentualAtingido);

        campanha.RegistrarEntrega(6);
        Assert.Equal(StatusCampanha.Encerrada, campanha.Status);
        Assert.False(campanha.EstaAberta(Agora));
    }

    [Fact(DisplayName = "RN11: campanha é encerrada após a data de término")]
    public void Rn11_EncerraNaDataDeTermino()
    {
        var campanha = NovaCampanha();
        Assert.False(campanha.EncerrarSeVencida(Agora.AddDays(10)));
        Assert.True(campanha.EncerrarSeVencida(Agora.AddDays(11)));
        Assert.Equal(StatusCampanha.Encerrada, campanha.Status);
    }

    [Fact(DisplayName = "RF07 e RF09: organização nasce Pendente e, se reprovada, volta para análise ao corrigir")]
    public void Organizacao_FluxoDeVerificacao()
    {
        var dados = new DadosOrganizacao("ONG", "19935181000176", "Rua", "Brasília", "contato", [CategoriaAlimento.Graos]);
        var organizacao = Organizacao.Criar(Guid.NewGuid(), dados, Agora);
        Assert.Equal(StatusOrganizacao.Pendente, organizacao.Status);
        Assert.Throws<AcessoNegadoException>(organizacao.GarantirVerificada);

        organizacao.Reprovar("Documentos ilegíveis", Agora);
        Assert.Equal(StatusOrganizacao.Reprovada, organizacao.Status);

        organizacao.Atualizar(dados with { Nome = "ONG Corrigida" });
        Assert.Equal(StatusOrganizacao.Pendente, organizacao.Status);
        Assert.Null(organizacao.MotivoReprovacao);
    }

    [Theory(DisplayName = "Validação de CPF e CNPJ pelos dígitos verificadores")]
    [InlineData("526.018.159-06", true, false)]
    [InlineData("526.018.159-07", false, false)]
    [InlineData("111.111.111-11", false, false)]
    [InlineData("19.935.181/0001-76", false, true)]
    [InlineData("19.935.181/0001-77", false, false)]
    public void DocumentoFiscal_Valida(string documento, bool cpfValido, bool cnpjValido)
    {
        Assert.Equal(cpfValido, DocumentoFiscal.CpfValido(documento));
        Assert.Equal(cnpjValido, DocumentoFiscal.CnpjValido(documento));
    }
}
