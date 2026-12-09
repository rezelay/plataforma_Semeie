using System.Reflection;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using Microsoft.AspNetCore.Mvc.ModelBinding.Metadata;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using Semeie.Api.Erros;
using Semeie.Api.Workers;
using Semeie.Application.Dtos;
using Semeie.Infrastructure.Seguranca;

namespace Semeie.Api.Configuracao;

public static class ConfiguracaoApi
{
    public static IServiceCollection AddApi(this IServiceCollection services, IConfiguration configuration) => services
        .AddControllersComValidacao()
        .AddCorsDoFrontEnd(configuration)
        .AddAutenticacaoJwt(configuration)
        .AddDocumentacaoSwagger()
        .AddProcessamentoDePrazos(configuration);

    private static IServiceCollection AddControllersComValidacao(this IServiceCollection services)
    {
        services
            .AddControllers(options =>
            {
                options.SuppressImplicitRequiredAttributeForNonNullableReferenceTypes = true;
                TraduzirMensagensDeBinding(options.ModelBindingMessageProvider);
            })
            .AddJsonOptions(options => options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()))
            .ConfigureApiBehaviorOptions(options => options.InvalidModelStateResponseFactory = RespostaModeloInvalido);

        services.ConfigureHttpJsonOptions(options =>
            options.SerializerOptions.Converters.Add(new JsonStringEnumConverter()));
        return services;
    }

    /// <summary>RNF05 e RNF09: erros de validação de entrada no formato padrão, com o campo inválido.</summary>
    private static IActionResult RespostaModeloInvalido(ActionContext contexto)
    {
        var erros = contexto.ModelState
            .Where(entrada => entrada.Value is { Errors.Count: > 0 })
            .SelectMany(entrada => entrada.Value!.Errors.Select(erro => CriarErroCampo(entrada.Key, erro)))
            .ToList();

        var resposta = new RespostaErro(StatusCodes.Status400BadRequest, "DADOS_INVALIDOS",
            "Um ou mais campos são inválidos.", erros);
        return new BadRequestObjectResult(resposta);
    }

    /// <summary>Erros de leitura do JSON (chave iniciada por "$") vêm do serializador, em inglês: trocamos por uma mensagem em português.</summary>
    private static ErroCampo CriarErroCampo(string chave, ModelError erro)
    {
        var veioDoJson = chave.StartsWith('$') || erro.Exception is not null || string.IsNullOrWhiteSpace(erro.ErrorMessage);
        var campo = chave.TrimStart('$', '.');
        campo = string.IsNullOrEmpty(campo) ? "corpo" : char.ToLowerInvariant(campo[0]) + campo[1..];
        var mensagem = veioDoJson ? "Valor ausente ou em formato inválido." : erro.ErrorMessage;
        return new ErroCampo(campo, mensagem);
    }

    private static void TraduzirMensagensDeBinding(DefaultModelBindingMessageProvider mensagens)
    {
        mensagens.SetAttemptedValueIsInvalidAccessor((valor, _) => $"O valor '{valor}' é inválido.");
        mensagens.SetMissingBindRequiredValueAccessor(_ => "O campo é obrigatório.");
        mensagens.SetMissingKeyOrValueAccessor(() => "O campo é obrigatório.");
        mensagens.SetMissingRequestBodyRequiredValueAccessor(() => "O corpo da requisição é obrigatório.");
        mensagens.SetNonPropertyAttemptedValueIsInvalidAccessor(valor => $"O valor '{valor}' é inválido.");
        mensagens.SetNonPropertyUnknownValueIsInvalidAccessor(() => "Valor inválido.");
        mensagens.SetNonPropertyValueMustBeANumberAccessor(() => "O valor deve ser um número.");
        mensagens.SetUnknownValueIsInvalidAccessor(_ => "Valor inválido.");
        mensagens.SetValueIsInvalidAccessor(valor => $"O valor '{valor}' é inválido.");
        mensagens.SetValueMustBeANumberAccessor(_ => "O valor deve ser um número.");
        mensagens.SetValueMustNotBeNullAccessor(_ => "O campo não pode ser nulo.");
    }

    public const string PoliticaCorsFrontEnd = "FrontEnd";

    /// <summary>
    /// Libera o front-end (outra origem) a chamar a API. As origens vêm da variável Cors__Origens,
    /// separadas por vírgula (ex.: http://localhost:5173,http://localhost:3000).
    /// </summary>
    private static IServiceCollection AddCorsDoFrontEnd(this IServiceCollection services, IConfiguration configuration)
    {
        var origens = (configuration["Cors:Origens"] ?? string.Empty)
            .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Select(origem => origem.TrimEnd('/'))
            .ToArray();

        return services.AddCors(options => options.AddPolicy(PoliticaCorsFrontEnd, politica =>
        {
            if (origens.Length > 0)
                politica.WithOrigins(origens).AllowAnyHeader().AllowAnyMethod().AllowCredentials(); // cookie HttpOnly de atualização
        }));
    }

    /// <summary>
    /// RF02, RF03, RNF03 e RNF04: autenticação por JWT. O token de acesso é curto e não guarda estado no servidor (RNF13);
    /// a sessão longa fica no token de atualização, que é revogável (tabela tokens_atualizacao).
    /// </summary>
    private static IServiceCollection AddAutenticacaoJwt(this IServiceCollection services, IConfiguration configuration)
    {
        var opcoes = configuration.GetSection(OpcoesJwt.Secao).Get<OpcoesJwt>() ?? new OpcoesJwt();
        if (opcoes.Chave.Length < OpcoesJwt.TamanhoMinimoChave)
            throw new InvalidOperationException(
                $"Defina a variável Jwt__Chave com pelo menos {OpcoesJwt.TamanhoMinimoChave} caracteres.");

        services
            .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(options =>
            {
                options.MapInboundClaims = false;
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidIssuer = opcoes.Emissor,
                    ValidateAudience = true,
                    ValidAudience = opcoes.Audiencia,
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = opcoes.ChaveAssinatura(),
                    ValidateLifetime = true,
                    ClockSkew = TimeSpan.FromSeconds(30),
                    NameClaimType = OpcoesJwt.ClaimNome,
                    RoleClaimType = OpcoesJwt.ClaimPerfil
                };
            });
        services.AddAuthorization();
        return services;
    }

    /// <summary>RNF10: Swagger com descrições e exemplos (comentários XML) e suporte ao token JWT.</summary>
    private static IServiceCollection AddDocumentacaoSwagger(this IServiceCollection services) =>
        services.AddSwaggerGen(options =>
        {
            options.SwaggerDoc("v1", new OpenApiInfo
            {
                Title = "Semeie API",
                Version = "v1",
                Description = "API da plataforma Semeie: conecta doadores de alimentos a organizações sociais verificadas. "
                    + "Faça login em POST /api/auth/login, copie o token e clique em Authorize."
            });

            options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
            {
                Type = SecuritySchemeType.Http,
                Scheme = "bearer",
                BearerFormat = "JWT",
                Description = "Cole apenas o token JWT devolvido pelo login."
            });
            options.AddSecurityRequirement(documento => new OpenApiSecurityRequirement
            {
                [new OpenApiSecuritySchemeReference("Bearer", documento)] = []
            });

            IncluirComentariosXml(options, typeof(Program).Assembly);
            IncluirComentariosXml(options, typeof(DoacaoRequest).Assembly);
        });

    private static void IncluirComentariosXml(Swashbuckle.AspNetCore.SwaggerGen.SwaggerGenOptions options, Assembly assembly)
    {
        var caminho = Path.Combine(AppContext.BaseDirectory, $"{assembly.GetName().Name}.xml");
        if (File.Exists(caminho))
            options.IncludeXmlComments(caminho, includeControllerXmlComments: true);
    }

    private static IServiceCollection AddProcessamentoDePrazos(this IServiceCollection services, IConfiguration configuration)
    {
        services.Configure<OpcoesPrazos>(configuration.GetSection(OpcoesPrazos.Secao));
        return services.AddHostedService<ProcessadorPrazosWorker>();
    }
}
