using Semeie.Domain.Comum;
using Semeie.Domain.Entidades;

namespace Semeie.Application.Dtos;

/// <summary>Conversão das entidades em DTOs de resposta.</summary>
public static class Mapeamentos
{
    public static UsuarioResponse ParaResposta(this Usuario u) =>
        new(u.Id, u.Nome, u.Email, DocumentoFiscal.Mascarar(u.Documento), u.Cidade, u.Perfil, u.TipoDoador, u.Ativo, u.CriadoEm);

    /// <summary>LGPD: o CNPJ só vai completo para quem precisa dele (o responsável e o administrador).</summary>
    public static OrganizacaoResponse ParaResposta(this Organizacao o, bool cnpjCompleto = false) =>
        new(o.Id, o.Nome, cnpjCompleto ? o.Cnpj : DocumentoFiscal.Mascarar(o.Cnpj), o.Endereco, o.Cidade, o.Contato, o.CategoriasAceitas,
            o.Status, o.MotivoReprovacao, o.CriadoEm, o.AnalisadaEm);

    public static DoacaoResponse ParaResposta(this Doacao d) =>
        new(d.Id, d.DoadorId, d.OrganizacaoId, d.CampanhaId, d.Descricao, d.Categoria, d.Quantidade, d.Unidade,
            d.DataValidade, d.Perecivel, d.PreparadoEm, d.ExpostoEmVitrine, d.EnderecoColeta, d.Status,
            d.DirecionadaEm, d.DirecionadaEm + Doacao.PrazoResposta, d.ColetaAgendadaPara, d.EntregueEm,
            d.MotivoRecusa, d.MotivoCancelamento, d.CriadoEm, d.AtualizadoEm);

    public static CampanhaResponse ParaResposta(this Campanha c, string? organizacaoNome = null) =>
        new(c.Id, c.OrganizacaoId, c.Titulo, c.Descricao, c.Categoria, c.Meta, c.Unidade, c.Cidade,
            c.DataTermino, c.Status, c.QuantidadeArrecadada, c.PercentualAtingido, c.MotivoCancelamento, c.CriadoEm,
            organizacaoNome);

    public static NotificacaoResponse ParaResposta(this Notificacao n) =>
        new(n.Id, n.DoacaoId, n.Mensagem, n.Lida, n.CriadoEm);

    public static DadosUsuario ParaDominio(this CadastroUsuarioRequest r) =>
        new(r.Nome, r.Email, r.Documento, r.Cidade, r.Perfil!.Value, r.TipoDoador);

    public static DadosOrganizacao ParaDominio(this OrganizacaoRequest r) =>
        new(r.Nome, r.Cnpj, r.Endereco, r.Cidade, r.Contato, r.CategoriasAceitas);

    public static DadosDoacao ParaDominio(this DoacaoRequest r) =>
        new(r.Descricao, r.Categoria!.Value, r.Quantidade!.Value, r.Unidade!.Value, r.DataValidade!.Value,
            r.Perecivel, r.PreparadoEm?.UtcDateTime, r.ExpostoEmVitrine, r.EnderecoColeta);

    public static DadosCampanha ParaDominio(this CampanhaRequest r) =>
        new(r.Titulo, r.Descricao, r.Categoria!.Value, r.Meta!.Value, r.Unidade!.Value, r.Cidade, r.DataTermino!.Value);
}
