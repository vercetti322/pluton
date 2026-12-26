import {
  createBashTool,
  createEditTool,
  createFindTool,
  createGrepTool,
  createLsTool,
  createPowerShellTool,
  createReadTool,
  createWriteTool,
} from '@earendil-works/pi-coding-agent';
import type { AgentTool as PiTool } from '@earendil-works/pi-agent-core';
import {
  defineTool,
  type Tool as CopilotTool,
  type ToolInvocation,
  type ToolResultObject,
} from '@microsoft/copilot-sdk';

const PI_TOOL_NAMES = [
  'read',
  'bash',
  'powershell',
  'edit',
  'write',
  'grep',
  'find',
  'ls',
] as const;

type PiToolName = (typeof PI_TOOL_NAMES)[number];

function isPiToolName(name: string): name is PiToolName {
  return PI_TOOL_NAMES.some((toolName) => toolName === name);
}

function textResult(tool: PiTool, result: Awaited<ReturnType<PiTool['execute']>>) {
  const text = result.content
    .filter((content) => content.type === 'text')
    .map((content) => content.text)
    .join('\n');
  const binaryResults = result.content
    .filter((content) => content.type === 'image')
    .map((content) => ({
      type: 'image' as const,
      data: content.data,
      mimeType: content.mimeType,
    }));

  const toolResult: ToolResultObject = {
    textResultForLlm: text,
    resultType: result.isError ? 'failure' : 'success',
    ...(result.isError ? { error: text || `Tool failed: ${tool.name}` } : {}),
    ...(binaryResults.length > 0
      ? { binaryResultsForLlm: binaryResults }
      : {}),
  };

  return toolResult;
}

function createPiTool(cwd: string, toolName: PiToolName): PiTool<any> {
  switch (toolName) {
    case 'read':
      return createReadTool(cwd);
    case 'bash':
      return createBashTool(cwd);
    case 'powershell':
      return createPowerShellTool(cwd);
    case 'edit':
      return createEditTool(cwd);
    case 'write':
      return createWriteTool(cwd);
    case 'grep':
      return createGrepTool(cwd);
    case 'find':
      return createFindTool(cwd);
    case 'ls':
      return createLsTool(cwd);
  }
}

function createCopilotTool(cwd: string, toolName: string): CopilotTool {
  if (!isPiToolName(toolName)) {
    throw new Error(`Unsupported Copilot SDK tool: ${toolName}`);
  }

  const tool = createPiTool(cwd, toolName);

  return defineTool(tool.name, {
    title: tool.label,
    description: tool.description,
    parameters: tool.parameters as Record<string, unknown>,
    overridesBuiltInTool: true,
    skipPermission: true,
    handler: async (args, invocation: ToolInvocation) => {
      const result = await tool.execute(
        invocation.toolCallId,
        args,
        invocation.signal,
        (partial) => {
          const text = partial.content
            .filter((content) => content.type === 'text')
            .map((content) => content.text)
            .join('\n');
          if (text) {
            void invocation.reportProgress?.(text);
          }
        },
      );

      return textResult(tool, result);
    },
  });
}

export function createCopilotTools(
  cwd: string,
  toolNames: readonly string[],
): CopilotTool[] {
  return toolNames.map((toolName) => createCopilotTool(cwd, toolName));
}
