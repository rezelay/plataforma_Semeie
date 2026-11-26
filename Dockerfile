# Etapa 1: compilação
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY Semeie.sln Directory.Build.props ./
COPY src/Semeie.Domain/Semeie.Domain.csproj src/Semeie.Domain/
COPY src/Semeie.Application/Semeie.Application.csproj src/Semeie.Application/
COPY src/Semeie.Infrastructure/Semeie.Infrastructure.csproj src/Semeie.Infrastructure/
COPY src/Semeie.Api/Semeie.Api.csproj src/Semeie.Api/
RUN dotnet restore src/Semeie.Api/Semeie.Api.csproj

COPY src/ src/
RUN dotnet publish src/Semeie.Api/Semeie.Api.csproj -c Release -o /app --no-restore

# Etapa 2: execução (usuário sem privilégios de root)
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
COPY --from=build /app .
USER $APP_UID
EXPOSE 8080
ENTRYPOINT ["dotnet", "Semeie.Api.dll"]
