import {
  getCurrentModel,
  supportsThinking,
  getAvailableThinkingLevels,
} from '../../sdk/agent/api';
import { getCommands, registerCommand } from './api';
import { getAvailableModels } from '../../sdk/auth/api';

// NOTE: handlers have temporary console.logs until frontend is implemented

registerCommand({
  name: 'help',
  description: 'List available commands',
  handler: () => {
    const commands = getCommands();
    commands.forEach((command) => {
      console.log(`/${command.name} - ${command.description}`);
    });
  },
});

registerCommand({
  name: 'model',
  description: 'Show the current model',
  handler: async (args, plutonSessionId) => {
    const models = await getAvailableModels();
    const currentModel = getCurrentModel(plutonSessionId);

    if (args.length === 0) {
      // Group models by provider.
      // Display models and mark the current model as selected.
      return;
    }

    // Resolve the requested provider and model from args.
    // Validate that the model exists in the available models.
    // Switch using setModel(plutonSessionId, providerId, modelId).
  },
});

registerCommand({
  name: 'think',
  description: 'View or change the thinking level',
  handler: async (args, plutonSessionId) => {
    const supported = supportsThinking(plutonSessionId);

    if (!supported) {
      // Display that the current model does not support thinking.
      return;
    }

    if (args.length === 0) {
      const levels = getAvailableThinkingLevels(plutonSessionId);
      const current = getCurrentModel(plutonSessionId)?.thinkingLevel;
      // Display available levels and mark the current level.
      return;
    }

    const [level] = args;
    // Validate the requested level.
    // Apply it using setThinkingLevel(plutonSessionId, level).
  },
});

registerCommand({
  name: 'settings',
  description: 'Open settings',
  handler: (_args, plutonSessionId) => {
    // Open the settings panel for this session which can be edited
    // will use 'getSettings()' or 'updateSettings()'
  },
});

registerCommand({
  name: 'compact',
  description: 'Compact the current conversation',
  handler: async (args, plutonSessionId) => {
    const customInstructions = args.join(' ').trim() || undefined;

    // Call compact(plutonSessionId, customInstructions).
    // Display the compaction result.
  },
});

registerCommand({
  name: 'cd',
  description: 'Change the working directory',
  handler: (_args, plutonSessionId) => {
    // Open directory picker.
    // Get selected directory path.
    // Create a new Pluton conversation using the selected path.
    // Keep the previous Pi session as the parent.
  },
});

registerCommand({
  name: 'resume',
  description: 'Resume an existing Pluton session',
  handler: (_args, plutonSessionId) => {
    // Open session picker.
    // List available Pluton sessions.
    // Let user select a session.
    // Restore the selected Pluton session.
  },
});

registerCommand({
  name: 'new',
  description: 'Create a new Pluton session',
  handler: (_args, _plutonSessionId) => {
    // Open directory picker.
    // Get selected working directory.
    // Create a new Pluton session.
    // Switch the TUI to the new session.
  },
});

registerCommand({
  name: 'rename',
  description: 'Rename the current session',
  handler: (_args, plutonSessionId) => {
    // Open rename input.
    // Get new session title.
    // Update session title.
  },
});

registerCommand({
  name: 'exit',
  description: 'Exit Pluton',
  handler: (_args, _plutonSessionId) => {
    // Gracefully shut down the TUI.
    // Dispose active runtimes.
    // Dispose the shared ModelRuntime.
    // Flush pending writes.
    // Exit the process.
  },
});

registerCommand({
  name: 'login',
  description: 'Manage provider authentication',
  handler: (_args, _plutonSessionId) => {
    // Open provider selection panel.
    // Show supported providers and their authentication status.
    // Let user select a provider.
    // Start the provider login flow.
    // Refresh model catalog after successful login.
  },
});

registerCommand({
  name: 'logout',
  description: 'Manage provider authentication',
  handler: (_args, _plutonSessionId) => {
    // Open provider selection panel.
    // Show providers with configured authentication.
    // Let user select a provider.
    // Log out from the selected provider.
    // Refresh model catalog after logout.
  },
});

registerCommand({
  name: 'skills',
  description: 'Browse available skills',
  handler: (_args, plutonSessionId) => {
    // Open skills panel.
    // List available skills with descriptions.
    // Let user inspect skill details.
  },
});

registerCommand({
  name: 'prompts',
  description: 'Browse prompt templates',
  handler: (_args, plutonSessionId) => {
    // Open prompt templates panel.
    // List available templates with descriptions.
    // Let user select a template.
    // Execute the selected template through prompt().
  },
});
