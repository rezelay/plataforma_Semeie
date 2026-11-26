/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** URL base da API Semeie, ex.: http://localhost:8080 */
  readonly VITE_API_URL?: string;
  /** "false" esconde os atalhos de contas de demonstração na tela de login. */
  readonly VITE_MOSTRAR_DEMO?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
