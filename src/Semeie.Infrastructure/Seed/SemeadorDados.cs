using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Semeie.Application.Interfaces;
using Semeie.Domain.Entidades;
using Semeie.Domain.Enums;
using Semeie.Infrastructure.Persistencia;

namespace Semeie.Infrastructure.Seed;

/// <summary>Configuração da carga inicial, lida das variáveis Seed__* (RNF06).</summary>
public sealed class OpcoesSeed
{
    public const string Secao = "Seed";

    public string AdminEmail { get; init; } = "admin@semeie.org";
    public string AdminSenha { get; init; } = string.Empty;
    public bool DadosExemplo { get; init; } = true;
    public string SenhaExemplo { get; init; } = string.Empty;
}

/// <summary>Cria o primeiro administrador e, opcionalmente, dados de exemplo. Só executa com o banco vazio.</summary>
internal sealed class SemeadorDados(
    SemeieDbContext contexto,
    IHashSenha hashSenha,
    IRelogio relogio,
    IOptions<OpcoesSeed> opcoes,
    ILogger<SemeadorDados> logger)
{
    private const string Cidade = "Brasília";

    public async Task SemearAsync(CancellationToken ct = default)
    {
        if (await contexto.Usuarios.AnyAsync(ct))
            return;

        var config = opcoes.Value;
        if (string.IsNullOrWhiteSpace(config.AdminSenha))
            throw new InvalidOperationException("Defina a variável Seed__AdminSenha para criar o administrador inicial.");

        CriarUsuario("Administrador Semeie", config.AdminEmail, "52601815906", PerfilUsuario.Administrador, null, config.AdminSenha);
        if (config.DadosExemplo)
            CriarDadosExemplo(config.SenhaExemplo);

        await contexto.SaveChangesAsync(ct);
        logger.LogInformation("Carga inicial concluída. Administrador: {Email}", config.AdminEmail);
    }

    private void CriarDadosExemplo(string senha)
    {
        if (string.IsNullOrWhiteSpace(senha))
            throw new InvalidOperationException("Defina a variável Seed__SenhaExemplo para criar os usuários de exemplo.");

        var agora = relogio.Agora;
        var maria = CriarUsuario("Maria Silva", "maria@semeie.org", "08301661305", PerfilUsuario.Doador, TipoDoador.PessoaFisica, senha);
        CriarUsuario("Restaurante Sabor do Cerrado", "restaurante@semeie.org", "62819482000163",
            PerfilUsuario.Doador, TipoDoador.Restaurante, senha);

        var responsavelBanco = CriarUsuario("João Pereira", "banco@semeie.org", "18609139034", PerfilUsuario.Organizacao, null, senha);
        var banco = Organizacao.Criar(responsavelBanco.Id, new DadosOrganizacao(
            "Banco de Alimentos Asa Norte", "19935181000176", "SCLN 210, Bloco B, Asa Norte", Cidade, "(61) 99999-0001",
            [CategoriaAlimento.Graos, CategoriaAlimento.Hortifruti, CategoriaAlimento.CestaBasica,
             CategoriaAlimento.RefeicaoPronta, CategoriaAlimento.Enlatados]), agora);
        banco.Aprovar(agora);
        contexto.Organizacoes.Add(banco);

        var responsavelInstituto = CriarUsuario("Ana Costa", "instituto@semeie.org", "99603082430", PerfilUsuario.Organizacao, null, senha);
        contexto.Organizacoes.Add(Organizacao.Criar(responsavelInstituto.Id, new DadosOrganizacao(
            "Instituto Mãos que Alimentam", "90937865000171", "QNM 40, Área Especial 2, Taguatinga", Cidade, "(61) 99999-0002",
            [CategoriaAlimento.Laticinios, CategoriaAlimento.Paes]), agora));

        contexto.Campanhas.Add(Campanha.Criar(banco.Id, new DadosCampanha(
            "Cestas de Natal", "Arrecadação de cestas básicas para 100 famílias da Estrutural.",
            CategoriaAlimento.CestaBasica, 100, UnidadeMedida.Cestas, Cidade,
            DateOnly.FromDateTime(agora).AddDays(60)), agora));

        contexto.Doacoes.Add(Doacao.Criar(maria.Id, TipoDoador.PessoaFisica, new DadosDoacao(
            "Arroz tipo 1, pacotes de 5 kg fechados", CategoriaAlimento.Graos, 20, UnidadeMedida.Kg,
            DateOnly.FromDateTime(agora).AddMonths(6), false, null, false, "QNM 12, Conjunto C, Casa 5, Ceilândia"), agora));
    }

    private Usuario CriarUsuario(string nome, string email, string documento, PerfilUsuario perfil, TipoDoador? tipo, string senha)
    {
        var usuario = Usuario.Criar(new DadosUsuario(nome, email, documento, Cidade, perfil, tipo), hashSenha.Gerar(senha), relogio.Agora);
        contexto.Usuarios.Add(usuario);
        return usuario;
    }
}
