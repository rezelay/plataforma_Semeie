using Semeie.Api.Configuracao;
using Semeie.Api.Erros;
using Semeie.Application;
using Semeie.Infrastructure;

var builder = WebApplication.CreateBuilder(args);

builder.Services
    .AddApplication()
    .AddInfrastructure(builder.Configuration)
    .AddApi(builder.Configuration);

var app = builder.Build();

// CORS antes de tudo: até as respostas de erro (401, 403, 409...) chegam ao front-end com os cabeçalhos.
app.UseCors(ConfiguracaoApi.PoliticaCorsFrontEnd);
app.UseMiddleware<TratamentoErrosMiddleware>();
app.UseStatusCodePages(TratamentoErrosMiddleware.EscreverRespostaVaziaAsync);

app.UseSwagger();
app.UseSwaggerUI(options =>
{
    options.SwaggerEndpoint("/swagger/v1/swagger.json", "Semeie API v1");
    options.DocumentTitle = "Semeie API";
});

app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.MapGet("/", () => Results.Redirect("/swagger")).ExcludeFromDescription();

await app.Services.InicializarBancoAsync();
await app.RunAsync();

/// <summary>Exposto para os testes de integração (WebApplicationFactory).</summary>
public partial class Program;
