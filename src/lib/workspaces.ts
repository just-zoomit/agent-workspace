import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { parseMdx } from './mdx';
import type { Workspace } from './workspace-types';

const slug = z.string().regex(/^[a-z0-9-]+$/);
const manifest = z.object({
  id: slug, version: z.string().min(1), title: z.string().min(1), description: z.string().min(1),
  author: z.object({ name: z.string().min(1), username: slug }), tags: z.array(z.string()),
  sections: z.array(z.object({ id: slug, title: z.string().min(1), file: z.string().regex(/^[\w-]+\.mdx$/), objectives: z.array(z.string()) })).min(1),
  sources: z.array(z.string().regex(/^src\/(?:[\w-]+\/)*[\w.-]+$/)),
  references: z.array(z.url({ protocol: /^https$/ })),
});

export function loadWorkspace(id: string): Workspace {
  const directory = join(process.cwd(), 'workspaces', slug.parse(id));
  const data = manifest.parse(JSON.parse(readFileSync(join(directory, 'workspace.json'), 'utf8')));
  if (data.id !== id || new Set(data.sections.map(section => section.id)).size !== data.sections.length) throw new Error('Workspace or section identifiers are invalid.');
  return {
    ...data,
    sections: data.sections.map(({ file, ...section }) => {
      const mdx = readFileSync(join(directory, 'sections', file), 'utf8');
      parseMdx(mdx);
      return { ...section, mdx };
    }),
    files: Object.fromEntries(data.sources.map(file => [file, readFileSync(join(directory, file), 'utf8')])),
  };
}
