using Semeie.Application.Comum;
using Semeie.Application.Dtos;
using Semeie.Application.Interfaces;
using Semeie.Domain.Entidades;
using Semeie.Domain.Enums;
using Semeie.Domain.Excecoes;

namespace Semeie.Application.Servicos;

/// <summary>RF12 a RF20 e RF24: ciclo de vida da doação, do cadastro à entrega.</summary>
public sealed class DoacaoService(
    IDoacaoRepositorio doacoes,
    IOrganizacaoRepositorio organizacoes,
    ICampanhaRepositorio campanhas,
    IUsuarioRepositorio usuarios,
    Notificador notificador,
    IUnidadeDeTrabalho unidadeDeTrabalho,
    IRelogio relogio)
{
    /// <summary>RF12: cadastro da doação com status Cadastrada.</summary>
    public async Task<DoacaoResponse> CadastrarAsync(Guid doadorId, DoacaoRequest requisicao, CancellationToken ct)
    {
        var doador = await ObterDoadorAsync(doadorId, ct);
        var doacao = Doacao.Criar(doador.Id, doador.TipoDoador!.Value, requisicao.ParaDominio(), relogio.Agora);
        doacoes.Adicionar(doacao);
        return await NotificarESalvarAsync(doacao, "Sua doação foi cadastrada. Escolha uma organização para recebê-la.", ct);
    }

    /// <summary>RF18: edição pelo doador antes da coleta.</summary>
    public async Task<DoacaoResponse> EditarAsync(Guid doadorId, Guid id, DoacaoRequest requisicao, CancellationToken ct)
    {
        var doador = await ObterDoadorAsync(doadorId, ct);
        var doacao = await ObterDoacaoAsync(id, ct);
        doacao.Editar(doador.Id, doador.TipoDoador!.Value, requisicao.ParaDominio(), relogio.Agora);
        await unidadeDeTrabalho.SalvarAsync(ct);
        return doacao.ParaResposta();
    }

    /// <summary>Consulta permitida ao doador, à organização de destino e ao administrador.</summary>
    public async Task<DoacaoResponse> ObterAsync(UsuarioAutenticado solicitante, Guid id, CancellationToken ct)
    {
        var doacao = await ObterDoacaoAsync(id, ct);
        if (!await PodeConsultarAsync(solicitante, doacao, ct))
            throw new AcessoNegadoException("Você não tem acesso a esta doação.");

        return doacao.ParaResposta();
    }

    /// <summary>RF19: doações do doador, com filtro por status.</summary>
    public Task<ResultadoPaginado<DoacaoResponse>> ListarDoDoadorAsync(Guid doadorId, ConsultaDoacoes consulta, CancellationToken ct) =>
        ListarAsync(new FiltroDoacoes(DoadorId: doadorId, Status: consulta.Status), consulta, ct);

    /// <summary>RF19: doações direcionadas à organização do usuário.</summary>
    public async Task<ResultadoPaginado<DoacaoResponse>> ListarRecebidasAsync(Guid usuarioId, ConsultaDoacoes consulta, CancellationToken ct)
    {
        var organizacao = await organizacoes.ObterDoResponsavelOuNegarAsync(usuarioId, ct);
        return await ListarAsync(new FiltroDoacoes(OrganizacaoId: organizacao.Id, Status: consulta.Status), consulta, ct);
    }

    /// <summary>RF27: todas as doações, para o administrador.</summary>
    public Task<ResultadoPaginado<DoacaoResponse>> ListarTodasAsync(ConsultaDoacoes consulta, CancellationToken ct) =>
        ListarAsync(new FiltroDoacoes(Status: consulta.Status), consulta, ct);

    /// <summary>RF13: organizações verificadas da cidade do doador que aceitam a categoria do alimento.</summary>
    public async Task<ResultadoPaginado<OrganizacaoResponse>> SugerirDestinosAsync(
        Guid doadorId, Guid id, ConsultaPaginada consulta, CancellationToken ct)
    {
        var doador = await ObterDoadorAsync(doadorId, ct);
        var doacao = await ObterDoacaoAsync(id, ct);
        doacao.GarantirDoador(doador.Id);

        var filtro = new FiltroOrganizacoes(StatusOrganizacao.Verificada, doador.Cidade, doacao.Categoria);
        return (await organizacoes.ListarAsync(filtro, consulta.ParaPaginacao(), ct)).Mapear(o => o.ParaResposta());
    }

    /// <summary>RF14: o doador escolhe uma das organizações indicadas.</summary>
    public async Task<DoacaoResponse> DirecionarAsync(Guid doadorId, Guid id, Guid organizacaoId, CancellationToken ct)
    {
        var doador = await ObterDoadorAsync(doadorId, ct);
        var doacao = await ObterDoacaoAsync(id, ct);
        var organizacao = await organizacoes.ObterPorIdAsync(organizacaoId, ct).OuNaoEncontrado("Organização não encontrada.");

        doacao.GarantirDoador(doador.Id);
        if (!MesmaCidade(organizacao.Cidade, doador.Cidade))
            throw new ConflitoException("A organização escolhida não está entre as indicadas: ela fica em outra cidade.");

        doacao.DirecionarPara(organizacao, relogio.Agora);
        AvisarOrganizacao(organizacao, doacao);
        return await NotificarESalvarAsync(doacao,
            $"Sua doação foi enviada para {organizacao.Nome}, que tem até 24 horas para responder.", ct);
    }

    /// <summary>RF24: vínculo da doação a uma campanha ativa, direcionando-a à organização da campanha.</summary>
    public async Task<DoacaoResponse> VincularCampanhaAsync(Guid doadorId, Guid id, Guid campanhaId, CancellationToken ct)
    {
        var doacao = await ObterDoacaoAsync(id, ct);
        var campanha = await campanhas.ObterPorIdAsync(campanhaId, ct).OuNaoEncontrado("Campanha não encontrada.");
        var organizacao = await organizacoes.ObterPorIdAsync(campanha.OrganizacaoId, ct)
            .OuNaoEncontrado("Organização da campanha não encontrada.");

        doacao.GarantirDoador(doadorId);
        doacao.VincularCampanha(campanha, organizacao, relogio.Agora);
        AvisarOrganizacao(organizacao, doacao);
        return await NotificarESalvarAsync(doacao,
            $"Sua doação foi vinculada à campanha \"{campanha.Titulo}\" e aguarda o aceite de {organizacao.Nome}.", ct);
    }

    /// <summary>RF15: aceite pela organização verificada de destino.</summary>
    public async Task<DoacaoResponse> AceitarAsync(Guid usuarioId, Guid id, CancellationToken ct)
    {
        var (organizacao, doacao) = await ObterParaOrganizacaoAsync(usuarioId, id, ct);
        doacao.Aceitar(organizacao.Id, relogio.Agora);
        return await NotificarESalvarAsync(doacao, $"{organizacao.Nome} aceitou sua doação. Agora é só agendar a coleta.", ct);
    }

    /// <summary>RF15: recusa com motivo. A doação volta a ficar disponível.</summary>
    public async Task<DoacaoResponse> RecusarAsync(Guid usuarioId, Guid id, string motivo, CancellationToken ct)
    {
        var (organizacao, doacao) = await ObterParaOrganizacaoAsync(usuarioId, id, ct);
        doacao.Recusar(organizacao.Id, motivo, relogio.Agora);
        return await NotificarESalvarAsync(doacao,
            $"{organizacao.Nome} recusou sua doação. Motivo: {doacao.MotivoRecusa} Escolha outra organização.", ct);
    }

    /// <summary>RF16: agendamento da coleta pelo doador ou pela organização de destino.</summary>
    public async Task<DoacaoResponse> AgendarColetaAsync(
        UsuarioAutenticado solicitante, Guid id, DateTimeOffset dataHora, CancellationToken ct)
    {
        var doacao = await ObterDoacaoAsync(id, ct);
        if (solicitante.Perfil == PerfilUsuario.Doador)
            doacao.GarantirDoador(solicitante.Id);
        else
            doacao.GarantirDestinatario((await organizacoes.ObterVerificadaDoResponsavelAsync(solicitante.Id, ct)).Id);

        doacao.AgendarColeta(dataHora.UtcDateTime, relogio.Agora);
        return await NotificarESalvarAsync(doacao,
            $"A coleta da sua doação foi agendada para {dataHora:dd/MM/yyyy HH:mm} (UTC{dataHora:zzz}).", ct);
    }

    /// <summary>RF17: a organização registra a coleta.</summary>
    public async Task<DoacaoResponse> RegistrarColetaAsync(Guid usuarioId, Guid id, CancellationToken ct)
    {
        var (organizacao, doacao) = await ObterParaOrganizacaoAsync(usuarioId, id, ct);
        doacao.RegistrarColeta(organizacao.Id, relogio.Agora);
        return await NotificarESalvarAsync(doacao, $"{organizacao.Nome} coletou sua doação.", ct);
    }

    /// <summary>RF17, RN09 e RN10: confirmação da entrega, que alimenta o progresso da campanha.</summary>
    public async Task<DoacaoResponse> ConfirmarEntregaAsync(Guid usuarioId, Guid id, CancellationToken ct)
    {
        var (organizacao, doacao) = await ObterParaOrganizacaoAsync(usuarioId, id, ct);
        doacao.ConfirmarEntrega(organizacao.Id, relogio.Agora);

        if (doacao.CampanhaId is { } campanhaId)
        {
            var campanha = await campanhas.ObterPorIdAsync(campanhaId, ct).OuNaoEncontrado("Campanha não encontrada.");
            campanha.RegistrarEntrega(doacao.Quantidade);
        }

        return await NotificarESalvarAsync(doacao, $"Sua doação foi entregue por {organizacao.Nome}. Obrigado por doar!", ct);
    }

    /// <summary>RN08: cancelamento pelo doador (antes da coleta) ou pela organização (com motivo).</summary>
    public async Task<DoacaoResponse> CancelarAsync(UsuarioAutenticado solicitante, Guid id, string? motivo, CancellationToken ct)
    {
        var doacao = await ObterDoacaoAsync(id, ct);
        if (solicitante.Perfil == PerfilUsuario.Doador)
        {
            doacao.CancelarPeloDoador(solicitante.Id, motivo, relogio.Agora);
        }
        else
        {
            var organizacao = await organizacoes.ObterDoResponsavelOuNegarAsync(solicitante.Id, ct);
            doacao.CancelarPelaOrganizacao(organizacao.Id, motivo, relogio.Agora);
        }

        return await NotificarESalvarAsync(doacao, $"Sua doação foi cancelada. Motivo: {doacao.MotivoCancelamento}", ct);
    }

    private async Task<ResultadoPaginado<DoacaoResponse>> ListarAsync(FiltroDoacoes filtro, ConsultaPaginada consulta, CancellationToken ct) =>
        (await doacoes.ListarAsync(filtro, consulta.ParaPaginacao(), ct)).Mapear(d => d.ParaResposta());

    private async Task<(Organizacao Organizacao, Doacao Doacao)> ObterParaOrganizacaoAsync(Guid usuarioId, Guid id, CancellationToken ct)
    {
        var organizacao = await organizacoes.ObterVerificadaDoResponsavelAsync(usuarioId, ct);
        var doacao = await ObterDoacaoAsync(id, ct);
        return (organizacao, doacao);
    }

    private async Task<bool> PodeConsultarAsync(UsuarioAutenticado solicitante, Doacao doacao, CancellationToken ct) =>
        solicitante.Perfil switch
        {
            PerfilUsuario.Administrador => true,
            PerfilUsuario.Doador => doacao.PertenceAoDoador(solicitante.Id),
            _ => await organizacoes.ObterPorResponsavelAsync(solicitante.Id, ct) is { } organizacao
                 && doacao.EstaDirecionadaPara(organizacao.Id)
        };

    private void AvisarOrganizacao(Organizacao organizacao, Doacao doacao) =>
        notificador.Avisar(organizacao.UsuarioResponsavelId,
            $"Nova doação de {doacao.Quantidade} {doacao.Unidade} ({doacao.Categoria}) aguarda sua resposta em até 24 horas.",
            doacao.Id);

    private async Task<DoacaoResponse> NotificarESalvarAsync(Doacao doacao, string mensagem, CancellationToken ct)
    {
        notificador.AvisarDoador(doacao, mensagem);
        await unidadeDeTrabalho.SalvarAsync(ct);
        return doacao.ParaResposta();
    }

    private Task<Doacao> ObterDoacaoAsync(Guid id, CancellationToken ct) =>
        doacoes.ObterPorIdAsync(id, ct).OuNaoEncontrado("Doação não encontrada.");

    private Task<Usuario> ObterDoadorAsync(Guid doadorId, CancellationToken ct) =>
        usuarios.ObterPorIdAsync(doadorId, ct).OuNaoEncontrado("Doador não encontrado.");

    private static bool MesmaCidade(string a, string b) =>
        string.Equals(a.Trim(), b.Trim(), StringComparison.OrdinalIgnoreCase);
}
