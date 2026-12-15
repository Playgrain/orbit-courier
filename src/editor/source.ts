import type { LevelDef } from '../sim/types.ts';

/** A level as the text of its data file, ready to save as src/levels/<id>.ts. */
export function levelSource(def: LevelDef): string {
  const fields = Object.entries(def)
    .filter(([key]) => key !== 'solutions')
    .map(([key, value]) => `  ${key}: ${write(value, '  ')},\n`);
  return `import type { LevelDef } from '../sim/types.ts';

export const level: LevelDef = {
${fields.join('')}  solutions: ${write(def.solutions, '  ')},
};
`;
}

/** Short values go on one line, longer ones are split up. */
function write(value: unknown, indent: string): string {
  if (typeof value === 'string') return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'`;
  if (typeof value !== 'object' || value === null) return String(value);
  const list = Array.isArray(value);
  const parts = (deeper: string) =>
    list ? value.map((v) => write(v, deeper)) : Object.entries(value).map(([k, v]) => `${k}: ${write(v, deeper)}`);
  const [open, close, space] = list ? ['[', ']', ''] : ['{', '}', ' '];
  const line = parts('').join(', ');
  if (line === '') return open + close;
  const holdsObjects = list && value.some((v) => typeof v === 'object');
  if (!holdsObjects && !line.includes('\n') && line.length < 110) return open + space + line + space + close;
  return `${open}\n${parts(indent + '  ').map((p) => `${indent}  ${p},\n`).join('')}${indent}${close}`;
}
