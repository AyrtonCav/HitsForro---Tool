/**
 * Guarda a regra 1 da arquitetura: `src/engine/` não importa React, Zustand,
 * Tailwind nem nada de `src/ui`/`src/features`/`src/app`.
 *
 * É a regra mais fácil de quebrar sem perceber (um import "só para o tipo"),
 * e a que mais custa: sem ela o motor deixa de ser testável fora do browser e
 * passa a arrastar a UI junto.
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const ENGINE = path.join(process.cwd(), 'src', 'engine');

function files(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return files(full);
    return entry.isFile() && entry.name.endsWith('.ts') ? [full] : [];
  });
}

const PROHIBITED = [
  /from\s+['"]react['"]/,
  /from\s+['"]react-dom/,
  /from\s+['"]zustand/,
  /from\s+['"].*\/ui\//,
  /from\s+['"].*\/features\//,
  /from\s+['"].*\/app\//,
  /from\s+['"].*\.css['"]/,
];

describe('pureza do engine', () => {
  const engineFiles = files(ENGINE);

  it('encontra os módulos do motor', () => {
    expect(engineFiles.length).toBe(9);
  });

  it('nenhum arquivo importa UI, React ou Zustand', () => {
    const violations: string[] = [];
    for (const file of engineFiles) {
      const src = fs.readFileSync(file, 'utf8');
      for (const rule of PROHIBITED) {
        if (rule.test(src)) violations.push(`${path.relative(process.cwd(), file)} → ${rule}`);
      }
    }
    expect(violations).toEqual([]);
  });

  it('só importa de dentro do próprio engine', () => {
    const outside = engineFiles.filter((file) => {
      const src = fs.readFileSync(file, 'utf8');
      return [...src.matchAll(/from\s+['"]([^'"]+)['"]/g)].some((m) => {
        const spec = m[1];
        if (!spec.startsWith('.')) return true; // pacote npm
        const resolved = path.resolve(path.dirname(file), spec);
        return !resolved.startsWith(ENGINE);
      });
    });
    expect(outside.map((f) => path.relative(process.cwd(), f))).toEqual([]);
  });
});
