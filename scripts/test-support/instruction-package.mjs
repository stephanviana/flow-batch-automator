// Synthetic compiler contracts only. Never installed by the application.
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
const formats = [
  'factory',
  'factory-group',
  'factory-truck',
  'factory-inclined',
  'factory-trio',
  'factory-cascade',
  'pov',
  'full-pov',
  'seller',
  'clone',
];
export const animationTemplates = Object.entries({
  factory: 'Fábrica',
  'factory-inclined': 'Esteira inclinada',
  'factory-trio': 'Fábrica Trio',
  'factory-cascade': 'Fábrica Cascata',
  seller: 'Vendedora',
  pov: 'POV',
  clone: 'Clonagem',
})
  .map(
    ([role, heading]) =>
      `## ${heading} — fixture\n\n\`\`\`text\nRole: ${role}. Duration: {{duracao_segundos}}.\n{{direcao}}\n{{fala}}\nVisual exclusions: synthetic fixture.\n\`\`\``,
  )
  .join('\n\n');
export function instructionFiles() {
  return {
    'instrucoes/rotas.json': JSON.stringify({
      version: 2,
      animation: 'instrucoes/animacao.md',
      common: ['instrucoes/geral.md'],
      formats: Object.fromEntries(
        formats.map((format) => [format, [`instrucoes/${format}.md`]]),
      ),
    }),
    'instrucoes/geral.md': 'Synthetic common document.',
    'instrucoes/animacao.md': animationTemplates,
    ...Object.fromEntries(
      formats.map((format) => [
        `instrucoes/${format}.md`,
        `Synthetic ${format} document.`,
      ]),
    ),
  };
}
export function installInstructions(root) {
  rmSync(join(root, 'biblioteca.md'), { force: true });
  rmSync(join(root, 'base.md'), { force: true });
  rmSync(join(root, 'formatos'), { recursive: true, force: true });
  for (const [path, text] of Object.entries(instructionFiles())) {
    const destination = join(root, path);
    mkdirSync(dirname(destination), { recursive: true });
    writeFileSync(destination, text, { mode: 0o600 });
  }
}

export function dynamicFormatFiles(
  id = 'local-demo',
  images = { hook: 'hook', body: 'hook', cta: 'hook' },
  marker = 'captured fixture',
) {
  const file = `formatos/${id}.md`;
  return {
    [file]: `# Formato local sintético\n\nInstruções de fixture.\n\n## Demonstração — fixture\n\n\`\`\`text\n${marker}. Duration: {{duracao_segundos}}.\nDialogue: {{fala}}\nVisual exclusions: synthetic fixture.\n\`\`\`\n`,
    [`formatos/${id}.json`]: JSON.stringify(
      {
        version: 1,
        id,
        name: `Formato local ${id}`,
        images,
        templates: Object.fromEntries(
          ['hook', 'body', 'cta'].map((stage) => [
            stage,
            { file, heading: 'Demonstração' },
          ]),
        ),
      },
      null,
      2,
    ),
  };
}
