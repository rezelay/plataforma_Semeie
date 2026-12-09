using Semeie.Domain.Comum;
using Semeie.Domain.Enums;
using Semeie.Domain.Excecoes;

namespace Semeie.Domain.Entidades;

/// <summary>ONG, instituto ou banco de alimentos que recebe doações após ser verificado.</summary>
public sealed class Organizacao : Entidade
{
    public Guid UsuarioResponsavelId { get; private set; }
    public string Nome { get; private set; } = null!;
    public string Cnpj { get; private set; } = null!;
    public string Endereco { get; private set; } = null!;
    public string Cidade { get; private set; } = null!;
    public string Contato { get; private set; } = null!;
    public List<CategoriaAlimento> CategoriasAceitas { get; private set; } = [];
    public StatusOrganizacao Status { get; private set; }
    public string? MotivoReprovacao { get; private set; }
    public DateTime? AnalisadaEm { get; private set; }

    public bool EstaVerificada => Status == StatusOrganizacao.Verificada;

    private Organizacao() { }

    /// <summary>RF06/RF07: toda organização nova começa como Pendente.</summary>
    public static Organizacao Criar(Guid usuarioResponsavelId, DadosOrganizacao dados, DateTime agora)
    {
        var organizacao = new Organizacao
        {
            UsuarioResponsavelId = usuarioResponsavelId,
            Status = StatusOrganizacao.Pendente,
            CriadoEm = agora
        };
        organizacao.AplicarDados(dados);
        return organizacao;
    }

    /// <summary>RF09: atualiza os dados. Uma organização reprovada volta para análise (Pendente).</summary>
    public void Atualizar(DadosOrganizacao dados)
    {
        if (Status == StatusOrganizacao.Desativada)
            throw new ConflitoException("Organização desativada não pode ser alterada.");

        AplicarDados(dados);
        if (Status == StatusOrganizacao.Reprovada)
        {
            Status = StatusOrganizacao.Pendente;
            MotivoReprovacao = null;
        }
    }

    /// <summary>RF08: aprovação pelo administrador.</summary>
    public void Aprovar(DateTime agora)
    {
        GarantirPendente();
        Status = StatusOrganizacao.Verificada;
        AnalisadaEm = agora;
    }

    /// <summary>RF08: reprovação pelo administrador, com motivo obrigatório.</summary>
    public void Reprovar(string motivo, DateTime agora)
    {
        GarantirPendente();
        MotivoReprovacao = Guarda.TextoObrigatorio(motivo, "motivo", 500);
        Status = StatusOrganizacao.Reprovada;
        AnalisadaEm = agora;
    }

    /// <summary>RF11: desativação. A organização deixa de receber doações (RN01).</summary>
    public void Desativar()
    {
        if (Status == StatusOrganizacao.Desativada)
            throw new ConflitoException("A organização já está desativada.");

        Status = StatusOrganizacao.Desativada;
        AnonimizarDados();
    }

    /// <summary>LGPD: remove CNPJ e contato da organização desativada (o nome e o histórico são mantidos). Idempotente.</summary>
    public void AnonimizarDados()
    {
        Cnpj = string.Empty;
        Contato = "Removido";
    }

    public bool AceitaCategoria(CategoriaAlimento categoria) => CategoriasAceitas.Contains(categoria);

    /// <summary>RN01: só organização verificada recebe doações e cria campanhas.</summary>
    public void GarantirVerificada()
    {
        if (!EstaVerificada)
            throw new AcessoNegadoException("RN01: somente organizações verificadas pela administração podem realizar esta operação.");
    }

    private void GarantirPendente()
    {
        if (Status != StatusOrganizacao.Pendente)
            throw new ConflitoException($"Somente organizações pendentes podem ser analisadas. Status atual: {Status}.");
    }

    private void AplicarDados(DadosOrganizacao dados)
    {
        if (!DocumentoFiscal.CnpjValido(dados.Cnpj))
            throw new ValidacaoException("cnpj", "Informe um CNPJ válido.");
        if (dados.CategoriasAceitas is not { Count: > 0 })
            throw new ValidacaoException("categoriasAceitas", "Informe ao menos uma categoria de alimento aceita.");

        Nome = Guarda.TextoObrigatorio(dados.Nome, "nome", 150);
        Cnpj = DocumentoFiscal.Normalizar(dados.Cnpj);
        Endereco = Guarda.TextoObrigatorio(dados.Endereco, "endereco", 300);
        Cidade = Guarda.TextoObrigatorio(dados.Cidade, "cidade", 100);
        Contato = Guarda.TextoObrigatorio(dados.Contato, "contato", 150);
        CategoriasAceitas = dados.CategoriasAceitas
            .Select(c => Guarda.EnumValido(c, "categoriasAceitas"))
            .Distinct()
            .ToList();
    }
}

/// <summary>Dados institucionais informados pela organização.</summary>
public sealed record DadosOrganizacao(
    string Nome,
    string Cnpj,
    string Endereco,
    string Cidade,
    string Contato,
    IReadOnlyCollection<CategoriaAlimento> CategoriasAceitas);
