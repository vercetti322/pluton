import type { PlutonCopilotModelCatalog } from '../adapters/copilot/types';
import type { PlutonSession } from './types';

export interface PlutonSlashModelOption {
  id: string;
  name: string;
}

export const PLUTON_SLASH_COMMANDS = [
  { command: '/clear', description: 'Clear the conversation' },
  { command: '/model', description: 'Change the active model' },
  { command: '/session', description: 'Rename this session' },
  { command: '/sessions', description: 'Switch Pluton sessions' },
  { command: '/exit', description: 'Close Pluton' },
] as const;

export type PlutonSlashCommandResult =
  | { type: 'cleared' }
  | {
      type: 'models';
      models: PlutonSlashModelOption[];
    }
  | { type: 'sessions'; sessions: PlutonSession[] }
  | { type: 'session-renamed'; name: string }
  | { type: 'model-selected'; modelId: string }
  | { type: 'exited' };

export interface PlutonSlashCommandActions {
  clearConversation: () => void | Promise<void>;
  selectModel: (modelId: string) => Promise<void>;
  renameSession: (name: string) => Promise<void>;
  listSessions: () => Promise<PlutonSession[]>;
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
      return { type: 'models', models: this.getModels() };
    }

    const normalizedName = modelName.toLowerCase();
    const model = this.getModels().find(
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

  private getModels(): PlutonSlashModelOption[] {
    const models = this.catalog.models.map(({ id, name }) => ({
      id,
      name:
        id === 'fusion'
          ? 'Copilot Fusion'
          : name,
    }));

    if (!models.some(({ id }) => id === 'fusion')) {
      models.unshift({ id: 'fusion', name: 'Copilot Fusion' });
    }

    return models;
  }

  async exit(): Promise<PlutonSlashCommandResult> {
    await this.actions.exit();
    return { type: 'exited' };
  }

  async sessions(): Promise<PlutonSlashCommandResult> {
    const sessions = await this.actions.listSessions();
    return {
      type: 'sessions',
      sessions: sessions
        .filter((session) => session.harness.id === 'github-copilot')
        .sort((a, b) => b.activeAt - a.activeAt),
    };
  }

  async renameSession(name: string): Promise<PlutonSlashCommandResult> {
    const title = name.trim();
    if (!title) {
      throw new Error('Usage: /session <name>');
    }

    await this.actions.renameSession(title);
    return { type: 'session-renamed', name: title };
  }

  async handle(input: string): Promise<PlutonSlashCommandResult> {
    const [command, ...args] = input.trim().split(/\s+/);

    switch (command?.toLowerCase()) {
      case '/clear':
        this.assertNoArguments(command, args);
        return this.clear();
      case '/model':
        return this.model(args.join(' ') || undefined);
      case '/sessions':
        this.assertNoArguments(command, args);
        return this.sessions();
      case '/session':
        return this.renameSession(args.join(' '));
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
