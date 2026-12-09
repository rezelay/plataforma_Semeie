using Semeie.Domain.Comum;
using Semeie.Domain.Enums;
using Semeie.Domain.Excecoes;

namespace Semeie.Domain.Entidades;

/// <summary>Pedido de arrecadação de uma organização verificada, com meta e prazo.</summary>
public sealed class Campanha : EntidadeVersionada
{
    public Guid OrganizacaoId { get; private set; }
    public string Titulo { get; private set; } = null!;
    public string Descricao { get; private set; } = null!;
    public CategoriaAlimento Categoria { get; private set; }
    public decimal Meta { get; private set; }
    public UnidadeMedida Unidade { get; private set; }
    public string Cidade { get; private set; } = null!;
    public DateOnly DataTermino { get; private set; }
    public StatusCampanha Status { get; private set; }
    public decimal QuantidadeArrecadada { get; private set; }
    public string? MotivoCancelamento { get; private set; }

    /// <summary>RF25: percentual da meta já arrecadado.</summary>
    public decimal PercentualAtingido => Math.Round(QuantidadeArrecadada / Meta * 100, 2);

    private Campanha() { }

    /// <summary>RF21: criação de campanha. A verificação da organização (RN01) é feita antes, no caso de uso.</summary>
    public static Campanha Criar(Guid organizacaoId, DadosCampanha dados, DateTime agora)
    {
        var campanha = new Campanha
        {
            OrganizacaoId = organizacaoId,
            Status = StatusCampanha.Ativa,
            CriadoEm = agora
        };
        campanha.AplicarDados(dados, agora);
        return campanha;
    }

    /// <summary>RF22: edição. Só campanhas ativas podem ser alteradas.</summary>
    public void Atualizar(DadosCampanha dados, DateTime agora)
    {
        GarantirAtiva();
        AplicarDados(dados, agora);
        EncerrarSeMetaAtingida();
    }

    /// <summary>RF22: encerramento manual pela organização.</summary>
    public void Encerrar()
    {
        GarantirAtiva();
        Status = StatusCampanha.Encerrada;
    }

    /// <summary>RF27: cancelamento pelo administrador por violação de regras da plataforma.</summary>
    public void Cancelar(string motivo)
    {
        if (Status == StatusCampanha.Cancelada)
            throw new ConflitoException("A campanha já está cancelada.");

        MotivoCancelamento = Guarda.TextoObrigatorio(motivo, "motivo", 500);
        Status = StatusCampanha.Cancelada;
    }

    /// <summary>RN11: a campanha aceita doações enquanto ativa, dentro do prazo e abaixo da meta.</summary>
    public bool EstaAberta(DateTime agora) =>
        Status == StatusCampanha.Ativa
        && Datas.Dia(agora) <= DataTermino
        && QuantidadeArrecadada < Meta;

    /// <summary>RN11 e RF24: valida se a doação pode ser vinculada à campanha.</summary>
    public void GarantirQueAceita(Doacao doacao, DateTime agora)
    {
        if (!EstaAberta(agora))
            throw new ConflitoException("RN11: a campanha está encerrada e não recebe novas doações.");
        if (doacao.Categoria != Categoria)
            throw new ConflitoException($"A campanha aceita apenas a categoria {Categoria}.");
        if (doacao.Unidade != Unidade)
            throw new ConflitoException($"A campanha mede o progresso em {Unidade}. Cadastre a doação nessa unidade.");
    }

    /// <summary>RN10 e RN11: soma uma doação entregue ao progresso e encerra a campanha ao atingir a meta.</summary>
    public void RegistrarEntrega(decimal quantidade)
    {
        QuantidadeArrecadada += quantidade;
        EncerrarSeMetaAtingida();
    }

    /// <summary>RN11: encerra a campanha cuja data de término já passou. Retorna true se encerrou.</summary>
    public bool EncerrarSeVencida(DateTime agora)
    {
        if (Status != StatusCampanha.Ativa || Datas.Dia(agora) <= DataTermino)
            return false;

        Status = StatusCampanha.Encerrada;
        return true;
    }

    private void EncerrarSeMetaAtingida()
    {
        if (Status == StatusCampanha.Ativa && QuantidadeArrecadada >= Meta)
            Status = StatusCampanha.Encerrada;
    }

    private void GarantirAtiva()
    {
        if (Status != StatusCampanha.Ativa)
            throw new ConflitoException($"Somente campanhas ativas podem ser alteradas. Status atual: {Status}.");
    }

    private void AplicarDados(DadosCampanha dados, DateTime agora)
    {
        if (dados.DataTermino < Datas.Dia(agora))
            throw new ValidacaoException("dataTermino", "A data de término não pode estar no passado.");

        Titulo = Guarda.TextoObrigatorio(dados.Titulo, "titulo", 150);
        Descricao = Guarda.TextoObrigatorio(dados.Descricao, "descricao", 1000);
        Categoria = Guarda.EnumValido(dados.Categoria, "categoria");
        Meta = Guarda.Positivo(dados.Meta, "meta", "RN04");
        Unidade = Guarda.EnumValido(dados.Unidade, "unidade");
        Cidade = Guarda.TextoObrigatorio(dados.Cidade, "cidade", 100);
        DataTermino = dados.DataTermino;
    }
}

/// <summary>Dados editáveis de uma campanha.</summary>
public sealed record DadosCampanha(
    string Titulo,
    string Descricao,
    CategoriaAlimento Categoria,
    decimal Meta,
    UnidadeMedida Unidade,
    string Cidade,
    DateOnly DataTermino);
