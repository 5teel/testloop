/// <reference types="vite/client" />
/// <reference types="@testing-library/jest-dom" />

interface ImportMetaEnv {
  readonly VITE_TESTLOOP_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
