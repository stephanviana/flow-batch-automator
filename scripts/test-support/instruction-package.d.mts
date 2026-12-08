export const animationTemplates: string;
export function instructionFiles(): Record<string, string>;
export function installInstructions(root: string): void;
export function dynamicFormatFiles(
  id?: string,
  images?: {
    hook: 'hook';
    body: 'hook' | 'body';
    cta: 'hook' | 'body' | 'cta';
  },
  marker?: string,
): Record<string, string>;
