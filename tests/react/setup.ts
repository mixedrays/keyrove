export {};

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}

declare module 'vitest' {
  interface ProvidedContext {
    reactMajor: string;
  }
}

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
