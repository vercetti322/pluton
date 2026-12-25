import { PromptContext } from './types';
import {
  buildIdentitySection,
  buildOperatingPrinciplesSection,
  buildBuiltInToolsSection,
  buildCodingGuidelinesSection,
  buildSafetySection,
  buildSkillsSection,
  buildProjectInstructionsSection,
  buildEnvironmentSection,
} from './sections';

/**
 * Build custom Pluton's minimal & focussed prompt, with customizations
 * like agent instructions, skills and built-in tools (read, edit, write, 
 * bash, codemode, question)
 *
 * @param context context of resources
 * @returns
 */
export function buildSystemPrompt(context: PromptContext) {
  const sections = [
    buildIdentitySection(),
    buildOperatingPrinciplesSection(),
    buildSafetySection(),
    buildCodingGuidelinesSection(),
    buildBuiltInToolsSection(),
    buildProjectInstructionsSection(context),
    buildSkillsSection(context),
    buildEnvironmentSection(context),
  ];

  return sections.filter((section) => section.length > 0).join('\n\n');
}
