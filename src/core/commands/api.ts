import { PlutonCommand } from './types';

const commands = new Map<string, PlutonCommand>();

/**
 * Register a new '/' command
 *
 * @param command pluton command object
 */
export function registerCommand(command: PlutonCommand): void {
  if (commands.has(command.name)) {
    throw new Error(`Command already registered: /${command.name}`);
  }

  commands.set(command.name, command);
}

/**
 * Get list of all '/' commands
 *
 * @returns pluton's command array
 */
export function getCommands(): PlutonCommand[] {
  return [...commands.values()];
}

/**
 * Get specific '/' command
 *
 * @param name pluton command name
 * @returns pluton command object (if present)
 */
export function getCommand(name: string): PlutonCommand | undefined {
  return commands.get(name);
}

export async function executeCommand(
  input: string,
  plutonSessionId: string,
): Promise<void> {
  const trimmed = input.trim();
  if (!trimmed.startsWith('/')) {
    throw new Error('Invalid command: expected a slash command');
  }

  const [name, ...args] = trimmed.slice(1).split(/\s+/);
  if (!name) {
    throw new Error('Command name is required');
  }

  const command = getCommand(name);
  if (!command) {
    throw new Error(`Unknown command: /${name}`);
  }

  await command.handler(args, plutonSessionId);
}
