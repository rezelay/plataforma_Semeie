using Semeie.Application.Interfaces;
using Semeie.Domain.Comum;
using Semeie.Domain.Excecoes;

namespace Semeie.Application.Servicos;

/// <summary>RN12: cada e-mail, CPF ou CNPJ pertence a uma única conta.</summary>
public sealed class VerificadorUnicidade(IUsuarioRepositorio usuarios, IOrganizacaoRepositorio organizacoes)
{
    public async Task GarantirEmailDisponivelAsync(string email, Guid? usuarioAtualId, CancellationToken ct)
    {
        if (await usuarios.EmailEmUsoAsync(email, usuarioAtualId, ct))
            throw new ConflitoException("RN12: este e-mail já está associado a outra conta.");
    }

    /// <summary>
    /// O documento não pode estar em uso por outro usuário nem por outra organização.
    /// O responsável pode usar o próprio CNPJ na organização que cadastra.
    /// </summary>
    public async Task GarantirDocumentoDisponivelAsync(
        string documento, Guid? usuarioAtualId, Guid? organizacaoAtualId, CancellationToken ct)
    {
        var digitos = DocumentoFiscal.Normalizar(documento);
        if (await usuarios.DocumentoEmUsoAsync(digitos, usuarioAtualId, ct)
            || await organizacoes.CnpjEmUsoAsync(digitos, organizacaoAtualId, ct))
            throw new ConflitoException("RN12: este CPF ou CNPJ já está associado a outra conta.");
    }
}
