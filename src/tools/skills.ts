/**
 * Skills: the plugin's Agent Skills (plugins/ninjaone/skills/<name>/SKILL.md), served
 * by the server itself so every lane carries them, including the Claude Desktop .mcpb,
 * which has no manifest field for skills, and the remote lanes, which have no plugin.
 *
 *  - ninjaone_list_skills          name and description of every skill
 *  - ninjaone_get_skill            one skill's SKILL.md as Markdown
 *  - skill://ninjaone/<name>/SKILL.md   the same text as a resource
 *
 * The text is generated into src/generated/llms.ts by scripts/gen-docs.mjs, so
 * there is one source and the drift check catches an edit that was not regenerated.
 */

import { McpServer, ResourceTemplate } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { TOOL_PREFIX } from '../constants.js';
import { ToolError } from '../errors.js';
import { SKILLS } from '../generated/llms.js';
import { defineTool, type ToolContext } from '../spec.js';

export const SKILL_URI_PREFIX = 'skill://ninjaone/';

export function skillUri(name: string): string {
  return `${SKILL_URI_PREFIX}${name}/SKILL.md`;
}

function findSkill(name: string): (typeof SKILLS)[number] {
  const skill = SKILLS.find((s) => s.name === name);
  if (!skill) {
    throw new ToolError(
      `No skill named "${name}". Known skills: ${SKILLS.map((s) => s.name).join(', ')}.`,
      `Call ${TOOL_PREFIX}_list_skills and pass one of the listed names.`,
    );
  }
  return skill;
}

export function registerSkillTools(server: McpServer, ctx: ToolContext): void {
  defineTool(server, ctx, {
    name: `${TOOL_PREFIX}_list_skills`,
    kind: 'read',
    description:
      'List the bundled NinjaOne playbooks (Agent Skills): fleet triage, patch review, device investigation, alert hygiene, client review, ' +
      'ticketing, scripts, remote deploy, custom fields, device lifecycle, setup and API reference. Returns each name, description and resource URI. ' +
      `When a request matches one, call ${TOOL_PREFIX}_get_skill with its name and follow it. No API call.`,
    inputSchema: {},
    async handler() {
      return {
        count: SKILLS.length,
        skills: SKILLS.map((s) => ({ name: s.name, description: s.description, uri: skillUri(s.name) })),
        next_step: `Call ${TOOL_PREFIX}_get_skill with the name that matches the request.`,
      };
    },
  });

  defineTool(server, ctx, {
    name: `${TOOL_PREFIX}_get_skill`,
    kind: 'read',
    description:
      `Return one bundled playbook as Markdown (its SKILL.md: when to use it, the tools to call in order, and how to report). ` +
      `Get the name from ${TOOL_PREFIX}_list_skills. No API call.`,
    inputSchema: {
      name: z.string().min(1).max(64).describe('Skill name from ninjaone_list_skills, for example "fleet-triage".'),
    },
    async handler(args) {
      const skill = findSkill(String(args.name));
      return { name: skill.name, description: skill.description, uri: skillUri(skill.name), markdown: skill.markdown };
    },
  });
}

export function registerSkillResources(server: McpServer): void {
  server.registerResource(
    'ninjaone_skill',
    new ResourceTemplate(`${SKILL_URI_PREFIX}{name}/SKILL.md`, {
      list: async () => ({
        resources: SKILLS.map((s) => ({ uri: skillUri(s.name), name: `skill: ${s.name}`, description: s.description, mimeType: 'text/markdown' })),
      }),
      complete: { name: (value) => SKILLS.map((s) => s.name).filter((n) => n.startsWith(value)) },
    }),
    { description: 'A bundled NinjaOne playbook (Agent Skill) as Markdown.', mimeType: 'text/markdown' },
    async (uri, variables) => {
      const name = Array.isArray(variables.name) ? variables.name[0] : variables.name;
      const skill = findSkill(String(name));
      return { contents: [{ uri: uri.href, mimeType: 'text/markdown', text: skill.markdown }] };
    },
  );
}
