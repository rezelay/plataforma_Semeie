namespace Semeie.Api.Erros;

/// <summary>RNF09: formato único de erro devolvido pela API.</summary>
/// <param name="Status">Código HTTP.</param>
/// <param name="Codigo">Código do erro: DADOS_INVALIDOS, NAO_AUTENTICADO, ACESSO_NEGADO, NAO_ENCONTRADO, CONFLITO ou ERRO_INTERNO.</param>
/// <param name="Mensagem">Descrição do erro em português.</param>
/// <param name="Erros">Campos inválidos, quando houver.</param>
public sealed record RespostaErro(int Status, string Codigo, string Mensagem, IReadOnlyList<ErroCampo>? Erros = null)
{
    public static RespostaErro ParaStatus(int status, string? mensagem = null) => status switch
    {
        StatusCodes.Status400BadRequest => new(status, "DADOS_INVALIDOS", mensagem ?? "Requisição inválida."),
        StatusCodes.Status401Unauthorized => new(status, "NAO_AUTENTICADO", mensagem ?? "Token ausente, inválido ou expirado."),
        StatusCodes.Status403Forbidden => new(status, "ACESSO_NEGADO", mensagem ?? "Seu perfil não tem permissão para esta operação."),
        StatusCodes.Status404NotFound => new(status, "NAO_ENCONTRADO", mensagem ?? "Recurso não encontrado."),
        StatusCodes.Status405MethodNotAllowed => new(status, "METODO_NAO_PERMITIDO", mensagem ?? "Método HTTP não permitido nesta rota."),
        StatusCodes.Status409Conflict => new(status, "CONFLITO", mensagem ?? "A operação conflita com o estado atual do recurso."),
        StatusCodes.Status415UnsupportedMediaType => new(status, "TIPO_NAO_SUPORTADO", mensagem ?? "Envie o corpo em JSON (application/json)."),
        >= 500 => new(status, "ERRO_INTERNO", mensagem ?? "Ocorreu um erro inesperado. Tente novamente mais tarde."),
        _ => new(status, "ERRO", mensagem ?? "Não foi possível processar a requisição.")
    };
}

/// <param name="Campo">Nome do campo inválido.</param>
/// <param name="Mensagem">O que está errado no campo.</param>
public sealed record ErroCampo(string Campo, string Mensagem);
