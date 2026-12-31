import type { PlutonCopilotModelCatalog } from '../adapters/copilot/types';

export const PLUTON_SLASH_COMMANDS = [
  { command: '/clear', description: 'Clear the conversation' },
  { command: '/model', description: 'Change the active model' },
  { command: '/exit', description: 'Close Pluton' },
] as const;

export type PlutonSlashCommandResult =
  | { type: 'cleared' }
  | {
      type: 'models';
      catalog: PlutonCopilotModelCatalog;
    }
  | { type: 'model-selected'; modelId: string }
  | { type: 'exited' };

export interface PlutonSlashCommandActions {
  clearConversation: () => void | Promise<void>;
  selectModel: (modelId: string) => Promise<void>;
  exit: () => void | Promise<void>;
}

export class PlutonSlashCommandHandler {
  constructor(
    private readonly catalog: PlutonCopilotModelCatalog,
    private readonly actions: PlutonSlashCommandActions,
  ) {}

  async clear(): Promise<PlutonSlashCommandResult> {
    await this.actions.clearConversation();
    return { type: 'cleared' };
  }

  async model(modelName?: string): Promise<PlutonSlashCommandResult> {
    if (!modelName) {
      return { type: 'models', catalog: this.catalog };
    }

    const normalizedName = modelName.toLowerCase();
    const model = this.catalog.models.find(
      ({ id, name }) =>
        id.toLowerCase() === normalizedName ||
        name.toLowerCase() === normalizedName,
    );

    if (!model) {
      throw new Error(`Unknown Copilot model: ${modelName}`);
    }

    await this.actions.selectModel(model.id);
    return { type: 'model-selected', modelId: model.id };
  }

  async exit(): Promise<PlutonSlashCommandResult> {
    await this.actions.exit();
    return { type: 'exited' };
  }

  async handle(input: string): Promise<PlutonSlashCommandResult> {
    const [command, ...args] = input.trim().split(/\s+/);

    switch (command?.toLowerCase()) {
      case '/clear':
        this.assertNoArguments(command, args);
        return this.clear();
      case '/model':
        return this.model(args.join(' ') || undefined);
      case '/exit':
        this.assertNoArguments(command, args);
        return this.exit();
      default:
        throw new Error(`Unknown slash command: ${command ?? ''}`);
    }
  }

  private assertNoArguments(command: string, args: string[]): void {
    if (args.length > 0) {
      throw new Error(`Usage: ${command}`);
    }
  }
}
