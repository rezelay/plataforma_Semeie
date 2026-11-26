using Semeie.Domain.Entidades;
using Semeie.Domain.Enums;
using Semeie.Domain.Excecoes;

namespace Semeie.Tests.Dominio;

/// <summary>Regras de negócio da doação testadas direto no domínio, sem banco e sem HTTP.</summary>
public sealed class DoacaoTests
{
    private static readonly DateTime Agora = new(2026, 11, 23, 12, 0, 0, DateTimeKind.Utc);
    private static readonly DateOnly Hoje = DateOnly.FromDateTime(Agora);
    private static readonly Guid DoadorId = Guid.NewGuid();

    private static DadosDoacao Dados(
        decimal quantidade = 10,
        DateOnly? validade = null,
        bool perecivel = false,
        DateTime? preparadoEm = null,
        bool vitrine = false) =>
        new("Arroz", CategoriaAlimento.Graos, quantidade, UnidadeMedida.Kg, validade ?? Hoje.AddDays(30),
            perecivel, preparadoEm, vitrine, "Rua A, 10");

    private static Doacao NovaDoacao(DadosDoacao? dados = null) =>
        Doacao.Criar(DoadorId, TipoDoador.PessoaFisica, dados ?? Dados(), Agora);

    private static Organizacao OrganizacaoVerificada()
    {
        var organizacao = Organizacao.Criar(Guid.NewGuid(), new DadosOrganizacao(
            "ONG", "19935181000176", "Rua B", "Brasília", "contato", [CategoriaAlimento.Graos]), Agora);
        organizacao.Aprovar(Agora);
        return organizacao;
    }

    [Fact(DisplayName = "RN02: não permite validade vencida")]
    public void Rn02_ValidadeVencida()
    {
        var erro = Assert.Throws<ValidacaoException>(() => NovaDoacao(Dados(validade: Hoje.AddDays(-1))));
        Assert.Equal("dataValidade", erro.Campo);
    }

    [Theory(DisplayName = "RN04: quantidade deve ser maior que zero")]
    [InlineData(0)]
    [InlineData(-5)]
    public void Rn04_QuantidadeInvalida(decimal quantidade)
    {
        var erro = Assert.Throws<ValidacaoException>(() => NovaDoacao(Dados(quantidade)));
        Assert.Equal("quantidade", erro.Campo);
    }

    [Fact(DisplayName = "RN03: perecível exige validade que permita coleta em até 48 horas")]
    public void Rn03_PerecivelComValidadeCurta()
    {
        Assert.Throws<ValidacaoException>(() => NovaDoacao(Dados(validade: Hoje.AddDays(1), perecivel: true)));
        Assert.Equal(StatusDoacao.Cadastrada, NovaDoacao(Dados(validade: Hoje.AddDays(2), perecivel: true)).Status);
    }

    [Fact(DisplayName = "RN13: restaurante só doa alimento preparado há até 1 dia e exposto em vitrine")]
    public void Rn13_Restaurante()
    {
        DadosDoacao Prato(DateTime? preparo, bool vitrine) => Dados(preparadoEm: preparo, vitrine: vitrine);

        Assert.Throws<ValidacaoException>(() =>
            Doacao.Criar(DoadorId, TipoDoador.Restaurante, Prato(Agora.AddHours(-30), true), Agora));
        Assert.Throws<ValidacaoException>(() =>
            Doacao.Criar(DoadorId, TipoDoador.Restaurante, Prato(Agora.AddHours(-2), false), Agora));
        Assert.Throws<ValidacaoException>(() =>
            Doacao.Criar(DoadorId, TipoDoador.Restaurante, Prato(null, true), Agora));

        var valida = Doacao.Criar(DoadorId, TipoDoador.Restaurante, Prato(Agora.AddHours(-2), true), Agora);
        Assert.Equal(StatusDoacao.Cadastrada, valida.Status);
    }

    [Fact(DisplayName = "RN07: não permite pular etapas e segue a ordem completa")]
    public void Rn07_SequenciaDeStatus()
    {
        var organizacao = OrganizacaoVerificada();
        var doacao = NovaDoacao();
        doacao.DirecionarPara(organizacao, Agora);

        Assert.Throws<ConflitoException>(() => doacao.ConfirmarEntrega(organizacao.Id, Agora));
        Assert.Equal(StatusDoacao.Cadastrada, doacao.Status);

        doacao.Aceitar(organizacao.Id, Agora);
        doacao.AgendarColeta(Agora.AddDays(1), Agora);
        doacao.RegistrarColeta(organizacao.Id, Agora);
        doacao.ConfirmarEntrega(organizacao.Id, Agora);
        Assert.Equal(StatusDoacao.Entregue, doacao.Status);
    }

    [Fact(DisplayName = "RN05: doação aguardando resposta não pode ir para outra organização")]
    public void Rn05_UmaOrganizacaoPorVez()
    {
        var doacao = NovaDoacao();
        doacao.DirecionarPara(OrganizacaoVerificada(), Agora);

        Assert.Throws<ConflitoException>(() => doacao.DirecionarPara(OrganizacaoVerificada(), Agora.AddHours(1)));
    }

    [Fact(DisplayName = "RN06: após 24 horas sem resposta, a doação volta a ficar disponível")]
    public void Rn06_PrazoDeResposta()
    {
        var organizacao = OrganizacaoVerificada();
        var doacao = NovaDoacao();
        doacao.DirecionarPara(organizacao, Agora);
        var depoisDoPrazo = Agora.AddHours(25);

        Assert.Throws<ConflitoException>(() => doacao.Aceitar(organizacao.Id, depoisDoPrazo));
        Assert.True(doacao.LiberarSePrazoExpirado(depoisDoPrazo));
        Assert.Null(doacao.OrganizacaoId);

        doacao.DirecionarPara(OrganizacaoVerificada(), depoisDoPrazo);
        Assert.NotNull(doacao.OrganizacaoId);
    }

    [Fact(DisplayName = "RN08 e RN09: doador não cancela após a coleta; só a organização de destino confirma")]
    public void Rn08Rn09_CancelamentoEConfirmacao()
    {
        var organizacao = OrganizacaoVerificada();
        var doacao = NovaDoacao();
        doacao.DirecionarPara(organizacao, Agora);
        doacao.Aceitar(organizacao.Id, Agora);
        doacao.AgendarColeta(Agora.AddDays(1), Agora);
        doacao.RegistrarColeta(organizacao.Id, Agora);

        Assert.Throws<ConflitoException>(() => doacao.CancelarPeloDoador(DoadorId, null, Agora));
        Assert.Throws<AcessoNegadoException>(() => doacao.ConfirmarEntrega(Guid.NewGuid(), Agora));
    }
}
