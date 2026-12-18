export interface WebMcpToolDefinition<TArgs = Record<string, unknown>> {
  readonly name: string;
  readonly description: string;
  readonly inputSchema: Record<string, unknown>;
  execute(args: TArgs): Promise<unknown> | unknown;
}

export interface BrowserModelContext {
  registerTool<TArgs = Record<string, unknown>>(
    definition: WebMcpToolDefinition<TArgs>,
  ): void;
  unregisterTool?(name: string): void;
}

declare global {
  interface Document {
    readonly modelContext?: BrowserModelContext;
  }
}

declare module "react" {
  interface FormHTMLAttributes<T> {
    toolname?: string;
    tooldescription?: string;
  }

  interface InputHTMLAttributes<T> {
    toolparamdescription?: string;
  }

  interface SelectHTMLAttributes<T> {
    toolparamdescription?: string;
  }
}

export {};
