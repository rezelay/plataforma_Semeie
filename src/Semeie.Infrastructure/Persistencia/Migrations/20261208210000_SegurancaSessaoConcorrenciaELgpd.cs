using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Semeie.Infrastructure.Persistencia.Migrations
{
    /// <summary>
    /// Sessão com token de atualização revogável (tokens_atualizacao), controle de concorrência (Versao) e LGPD
    /// (CPF/CNPJ criptografados, com hash para a unicidade). Os registros antigos, em texto puro, são protegidos
    /// pela própria API na primeira inicialização (InicializarBancoAsync).
    /// </summary>
    public partial class SegurancaSessaoConcorrenciaELgpd : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_usuarios_Documento",
                table: "usuarios");

            migrationBuilder.DropIndex(
                name: "IX_organizacoes_Cnpj",
                table: "organizacoes");

            migrationBuilder.AlterColumn<string>(
                name: "Documento",
                table: "usuarios",
                type: "character varying(100)",
                maxLength: 100,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(14)",
                oldMaxLength: 14);

            migrationBuilder.AddColumn<string>(
                name: "DocumentoHash",
                table: "usuarios",
                type: "character varying(64)",
                maxLength: 64,
                nullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "Cnpj",
                table: "organizacoes",
                type: "character varying(100)",
                maxLength: 100,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(14)",
                oldMaxLength: 14);

            migrationBuilder.AddColumn<string>(
                name: "CnpjHash",
                table: "organizacoes",
                type: "character varying(64)",
                maxLength: 64,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "Versao",
                table: "campanhas",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "Versao",
                table: "doacoes",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.CreateTable(
                name: "tokens_atualizacao",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    UsuarioId = table.Column<Guid>(type: "uuid", nullable: false),
                    Hash = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    ExpiraEm = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    RevogadoEm = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    CriadoEm = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tokens_atualizacao", x => x.Id);
                    table.ForeignKey(
                        name: "FK_tokens_atualizacao_usuarios_UsuarioId",
                        column: x => x.UsuarioId,
                        principalTable: "usuarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_usuarios_DocumentoHash",
                table: "usuarios",
                column: "DocumentoHash",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_organizacoes_CnpjHash",
                table: "organizacoes",
                column: "CnpjHash",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_tokens_atualizacao_Hash",
                table: "tokens_atualizacao",
                column: "Hash",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_tokens_atualizacao_UsuarioId",
                table: "tokens_atualizacao",
                column: "UsuarioId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "tokens_atualizacao");

            migrationBuilder.DropIndex(
                name: "IX_usuarios_DocumentoHash",
                table: "usuarios");

            migrationBuilder.DropIndex(
                name: "IX_organizacoes_CnpjHash",
                table: "organizacoes");

            migrationBuilder.DropColumn(
                name: "DocumentoHash",
                table: "usuarios");

            migrationBuilder.DropColumn(
                name: "CnpjHash",
                table: "organizacoes");

            migrationBuilder.DropColumn(
                name: "Versao",
                table: "campanhas");

            migrationBuilder.DropColumn(
                name: "Versao",
                table: "doacoes");

            // Atenção: o valor criptografado não cabe em 14 caracteres. Reverter só faz sentido em banco sem dados protegidos.
            migrationBuilder.AlterColumn<string>(
                name: "Documento",
                table: "usuarios",
                type: "character varying(14)",
                maxLength: 14,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(100)",
                oldMaxLength: 100);

            migrationBuilder.AlterColumn<string>(
                name: "Cnpj",
                table: "organizacoes",
                type: "character varying(14)",
                maxLength: 14,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(100)",
                oldMaxLength: 100);

            migrationBuilder.CreateIndex(
                name: "IX_usuarios_Documento",
                table: "usuarios",
                column: "Documento",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_organizacoes_Cnpj",
                table: "organizacoes",
                column: "Cnpj",
                unique: true);
        }
    }
}
