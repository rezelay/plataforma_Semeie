using Semeie.Domain.Comum;
using Semeie.Domain.Enums;
using Semeie.Domain.Excecoes;

namespace Semeie.Domain.Entidades;

/// <summary>Oferta de alimentos de um doador, acompanhada do cadastro até a entrega.</summary>
public sealed class Doacao : EntidadeVersionada
{
    /// <summary>RN06: prazo para a organização responder.</summary>
    public static readonly TimeSpan PrazoResposta = TimeSpan.FromHours(24);

    /// <summary>RN03: antecedência mínima da validade de um alimento perecível.</summary>
    public static readonly TimeSpan JanelaColetaPerecivel = TimeSpan.FromHours(48);

    /// <summary>RN13: idade máxima de um alimento preparado por restaurante.</summary>
    public static readonly TimeSpan IdadeMaximaPreparo = TimeSpan.FromDays(1);

    /// <summary>RN07: ordem obrigatória das etapas.</summary>
    private static readonly StatusDoacao[] Sequencia =
    [
        StatusDoacao.Cadastrada,
        StatusDoacao.Aceita,
        StatusDoacao.ColetaAgendada,
        StatusDoacao.Coletada,
        StatusDoacao.Entregue
    ];

    private static readonly StatusDoacao[] StatusAntesDaColeta =
        [StatusDoacao.Cadastrada, StatusDoacao.Aceita, StatusDoacao.ColetaAgendada];

    public Guid DoadorId { get; private set; }
    public Guid? OrganizacaoId { get; private set; }
    public Guid? CampanhaId { get; private set; }
    public string Descricao { get; private set; } = null!;
    public CategoriaAlimento Categoria { get; private set; }
    public decimal Quantidade { get; private set; }
    public UnidadeMedida Unidade { get; private set; }
    public DateOnly DataValidade { get; private set; }
    public bool Perecivel { get; private set; }
    public DateTime? PreparadoEm { get; private set; }
    public bool ExpostoEmVitrine { get; private set; }
    public string EnderecoColeta { get; private set; } = null!;
    public StatusDoacao Status { get; private set; }
    public DateTime? DirecionadaEm { get; private set; }
    public DateTime? ColetaAgendadaPara { get; private set; }
    public DateTime? EntregueEm { get; private set; }
    public string? MotivoRecusa { get; private set; }
    public string? MotivoCancelamento { get; private set; }
    public DateTime AtualizadoEm { get; private set; }

    private Doacao() { }

    /// <summary>RF12: cadastro da doação, aplicando RN02, RN03, RN04 e RN13.</summary>
    public static Doacao Criar(Guid doadorId, TipoDoador tipoDoador, DadosDoacao dados, DateTime agora)
    {
        var doacao = new Doacao
        {
            DoadorId = doadorId,
            Status = StatusDoacao.Cadastrada,
            CriadoEm = agora
        };
        doacao.AplicarDados(dados, tipoDoador, agora);
        return doacao;
    }

    /// <summary>RF18: o doador edita a doação enquanto ela não foi coletada.</summary>
    public void Editar(Guid doadorId, TipoDoador tipoDoador, DadosDoacao dados, DateTime agora)
    {
        GarantirDoador(doadorId);
        GarantirAntesDaColeta("editada");
        AplicarDados(dados, tipoDoador, agora);
    }

    public bool PertenceAoDoador(Guid doadorId) => DoadorId == doadorId;

    public bool EstaDirecionadaPara(Guid organizacaoId) => OrganizacaoId == organizacaoId;

    /// <summary>RN06: a organização ainda está dentro do prazo de resposta.</summary>
    public bool AguardandoResposta(DateTime agora) =>
        Status == StatusDoacao.Cadastrada && OrganizacaoId is not null && agora < DirecionadaEm + PrazoResposta;

    /// <summary>RN06: a organização não respondeu em 24 horas.</summary>
    public bool PrazoRespostaExpirado(DateTime agora) =>
        Status == StatusDoacao.Cadastrada && OrganizacaoId is not null && agora >= DirecionadaEm + PrazoResposta;

    /// <summary>RF14 e RN05: direciona a doação a uma única organização verificada.</summary>
    public void DirecionarPara(Organizacao organizacao, DateTime agora)
    {
        if (Status != StatusDoacao.Cadastrada)
            throw new ConflitoException($"RN05: a doação está com status {Status} e não pode ser oferecida a outra organização.");
        if (AguardandoResposta(agora))
            throw new ConflitoException("RN05: a doação já aguarda a resposta de uma organização.");
        if (!organizacao.EstaVerificada)
            throw new ConflitoException("RN01: a organização escolhida não está verificada.");
        if (!organizacao.AceitaCategoria(Categoria))
            throw new ConflitoException($"A organização escolhida não aceita a categoria {Categoria}.");

        OrganizacaoId = organizacao.Id;
        CampanhaId = null;
        DirecionadaEm = agora;
        MotivoRecusa = null;
        AtualizadoEm = agora;
    }

    /// <summary>RF24 e RN11: vincula a doação a uma campanha aberta, direcionando-a à organização da campanha.</summary>
    public void VincularCampanha(Campanha campanha, Organizacao organizacao, DateTime agora)
    {
        if (campanha.OrganizacaoId != organizacao.Id)
            throw new ConflitoException("A organização informada não é a responsável pela campanha.");

        campanha.GarantirQueAceita(this, agora);
        DirecionarPara(organizacao, agora);
        CampanhaId = campanha.Id;
    }

    /// <summary>RF15: aceite pela organização de destino, dentro do prazo da RN06.</summary>
    public void Aceitar(Guid organizacaoId, DateTime agora)
    {
        GarantirDestinatario(organizacaoId);
        if (PrazoRespostaExpirado(agora))
            throw new ConflitoException("RN06: o prazo de 24 horas para responder a esta doação expirou.");

        AvancarPara(StatusDoacao.Aceita, agora);
    }

    /// <summary>RF15: recusa pela organização de destino. A doação volta a ficar disponível.</summary>
    public void Recusar(Guid organizacaoId, string motivo, DateTime agora)
    {
        GarantirDestinatario(organizacaoId);
        if (Status != StatusDoacao.Cadastrada)
            throw new ConflitoException($"Só é possível recusar doações ainda não aceitas. Status atual: {Status}.");

        LiberarParaOutrasOrganizacoes(Guarda.TextoObrigatorio(motivo, "motivo", 500), agora);
    }

    /// <summary>RN06: sem resposta em 24 horas, a doação volta a ficar disponível. Retorna true se liberou.</summary>
    public bool LiberarSePrazoExpirado(DateTime agora)
    {
        if (!PrazoRespostaExpirado(agora))
            return false;

        LiberarParaOutrasOrganizacoes("A organização não respondeu dentro do prazo de 24 horas.", agora);
        return true;
    }

    /// <summary>RF16: registra ou altera a data e o horário da coleta.</summary>
    public void AgendarColeta(DateTime dataHora, DateTime agora)
    {
        if (dataHora <= agora)
            throw new ValidacaoException("dataHoraColeta", "A coleta deve ser agendada para uma data futura.");
        if (dataHora > Datas.FimDoDia(DataValidade))
            throw new ValidacaoException("dataHoraColeta", "A coleta deve ocorrer até a data de validade do alimento.");

        if (Status == StatusDoacao.Aceita)
            AvancarPara(StatusDoacao.ColetaAgendada, agora);
        else if (Status != StatusDoacao.ColetaAgendada)
            throw new ConflitoException($"RN07: só é possível agendar a coleta de uma doação aceita. Status atual: {Status}.");

        ColetaAgendadaPara = dataHora;
        AtualizadoEm = agora;
    }

    /// <summary>RF17: a organização registra que coletou os alimentos.</summary>
    public void RegistrarColeta(Guid organizacaoId, DateTime agora)
    {
        GarantirDestinatario(organizacaoId);
        AvancarPara(StatusDoacao.Coletada, agora);
    }

    /// <summary>RF17 e RN09: somente a organização receptora confirma a entrega.</summary>
    public void ConfirmarEntrega(Guid organizacaoId, DateTime agora)
    {
        GarantirDestinatario(organizacaoId);
        AvancarPara(StatusDoacao.Entregue, agora);
        EntregueEm = agora;
    }

    /// <summary>RN08: o doador cancela somente antes da coleta.</summary>
    public void CancelarPeloDoador(Guid doadorId, string? motivo, DateTime agora)
    {
        GarantirDoador(doadorId);
        GarantirAntesDaColeta("cancelada pelo doador");
        Cancelar(string.IsNullOrWhiteSpace(motivo) ? "Cancelada pelo doador." : motivo, agora);
    }

    /// <summary>RN08: a organização cancela uma doação aceita, informando o motivo.</summary>
    public void CancelarPelaOrganizacao(Guid organizacaoId, string? motivo, DateTime agora)
    {
        GarantirDestinatario(organizacaoId);
        if (Status is StatusDoacao.Cadastrada)
            throw new ConflitoException("A doação ainda não foi aceita. Use a recusa em vez do cancelamento.");
        if (Status is StatusDoacao.Entregue or StatusDoacao.Cancelada)
            throw new ConflitoException($"A doação está com status {Status} e não pode ser cancelada.");

        Cancelar(Guarda.TextoObrigatorio(motivo, "motivo", 500), agora);
    }

    /// <summary>RN09: garante que a organização é a destinatária da doação.</summary>
    public void GarantirDestinatario(Guid organizacaoId)
    {
        if (!EstaDirecionadaPara(organizacaoId))
            throw new AcessoNegadoException("Somente a organização de destino pode realizar esta operação.");
    }

    public void GarantirDoador(Guid doadorId)
    {
        if (!PertenceAoDoador(doadorId))
            throw new AcessoNegadoException("Somente o doador que cadastrou a doação pode realizar esta operação.");
    }

    /// <summary>RN07: só avança para a próxima etapa da sequência, sem pular etapas.</summary>
    private void AvancarPara(StatusDoacao proximo, DateTime agora)
    {
        var indiceAtual = Array.IndexOf(Sequencia, Status);
        var proximoEsperado = indiceAtual >= 0 && indiceAtual < Sequencia.Length - 1
            ? Sequencia[indiceAtual + 1]
            : (StatusDoacao?)null;

        if (proximoEsperado != proximo)
            throw new ConflitoException($"RN07: não é permitido passar de {Status} para {proximo}. As etapas devem seguir a ordem.");

        Status = proximo;
        AtualizadoEm = agora;
    }

    private void Cancelar(string motivo, DateTime agora)
    {
        Status = StatusDoacao.Cancelada;
        MotivoCancelamento = motivo.Trim();
        AtualizadoEm = agora;
    }

    private void LiberarParaOutrasOrganizacoes(string motivo, DateTime agora)
    {
        OrganizacaoId = null;
        CampanhaId = null;
        DirecionadaEm = null;
        MotivoRecusa = motivo;
        AtualizadoEm = agora;
    }

    private void GarantirAntesDaColeta(string acao)
    {
        if (!StatusAntesDaColeta.Contains(Status))
            throw new ConflitoException($"RN08: a doação está com status {Status} e não pode mais ser {acao}.");
    }

    private void AplicarDados(DadosDoacao dados, TipoDoador tipoDoador, DateTime agora)
    {
        ValidarValidade(dados, agora);
        if (tipoDoador == TipoDoador.Restaurante)
            ValidarRegraRestaurante(dados, agora);

        Descricao = Guarda.TextoObrigatorio(dados.Descricao, "descricao", 500);
        Categoria = Guarda.EnumValido(dados.Categoria, "categoria");
        Quantidade = Guarda.Positivo(dados.Quantidade, "quantidade", "RN04");
        Unidade = Guarda.EnumValido(dados.Unidade, "unidade");
        DataValidade = dados.DataValidade;
        Perecivel = dados.Perecivel;
        PreparadoEm = dados.PreparadoEm;
        ExpostoEmVitrine = dados.ExpostoEmVitrine;
        EnderecoColeta = Guarda.TextoObrigatorio(dados.EnderecoColeta, "enderecoColeta", 300);
        AtualizadoEm = agora;
    }

    /// <summary>RN02 e RN03.</summary>
    private static void ValidarValidade(DadosDoacao dados, DateTime agora)
    {
        if (dados.DataValidade < Datas.Dia(agora))
            throw new ValidacaoException("dataValidade", "RN02: não é permitido cadastrar alimento com validade vencida.");

        if (dados.Perecivel && Datas.FimDoDia(dados.DataValidade) < agora + JanelaColetaPerecivel)
            throw new ValidacaoException("dataValidade",
                "RN03: alimento perecível precisa de validade que permita a coleta em até 48 horas.");
    }

    /// <summary>RN13: restaurante doa apenas alimento preparado há até 1 dia, não vendido e exposto em vitrine.</summary>
    private static void ValidarRegraRestaurante(DadosDoacao dados, DateTime agora)
    {
        if (dados.PreparadoEm is not { } preparadoEm)
            throw new ValidacaoException("preparadoEm", "RN13: restaurantes devem informar quando o alimento foi preparado.");
        if (preparadoEm > agora)
            throw new ValidacaoException("preparadoEm", "A data de preparo não pode estar no futuro.");
        if (agora - preparadoEm > IdadeMaximaPreparo)
            throw new ValidacaoException("preparadoEm", "RN13: restaurantes só podem doar alimentos preparados há no máximo 1 dia.");
        if (!dados.ExpostoEmVitrine)
            throw new ValidacaoException("expostoEmVitrine",
                "RN13: restaurantes só podem doar alimentos não vendidos que ficaram expostos em vitrine.");
    }
}

/// <summary>Dados do alimento informados pelo doador.</summary>
public sealed record DadosDoacao(
    string Descricao,
    CategoriaAlimento Categoria,
    decimal Quantidade,
    UnidadeMedida Unidade,
    DateOnly DataValidade,
    bool Perecivel,
    DateTime? PreparadoEm,
    bool ExpostoEmVitrine,
    string EnderecoColeta);
