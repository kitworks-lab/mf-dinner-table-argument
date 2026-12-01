import { chmodSync, existsSync, mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const OUTPUT_FILE = 'entry.txt';

export function resolveOutputDir(env: NodeJS.ProcessEnv = process.env): string {
  return env.OUTPUT_DIR || '/output';
}

export function emitEntry(text: string, outputDir: string = resolveOutputDir()): string {
  if (!existsSync(outputDir)) mkdirSync(outputDir, { recursive: true });
  const target = join(outputDir, OUTPUT_FILE);
  const temp = join(outputDir, `.${OUTPUT_FILE}.${process.pid}.tmp`);
  try {
    writeFileSync(temp, text, { encoding: 'utf8', mode: 0o644 });
    chmodSync(temp, 0o644);
    renameSync(temp, target);
  } catch (error) {
    rmSync(temp, { force: true });
    throw error;
  }
  chmodSync(target, 0o644);
  return target;
}