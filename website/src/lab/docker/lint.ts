// `docker build --check`: warnings with the line they are about.
import { lint, snippet, type Step, type Warn } from './build';

const slug = (r: string) => r.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2').toLowerCase();
export function lintText(steps: Step[], text: string, file: string): string {
  const w: Warn[] = []; lint(steps, w);
  return w.length ? w.map((x) => `WARNING: ${x.rule} - https://docs.docker.com/go/dockerfile/rule/${slug(x.rule)}/\n${x.text}\n${snippet(text, file, x.line, 2)}`).join('\n') : '';
}
