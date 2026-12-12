export type Section = { id: string; title: string; mdx: string; objectives: string[] };
export type Workspace = {
  id: string;
  version: string;
  title: string;
  description: string;
  author: { name: string; username: string };
  tags: string[];
  sections: Section[];
  files: Record<string, string>;
  references: string[];
};
export type Draft = Workspace & {
  origin?: Pick<Workspace, 'id' | 'title' | 'version' | 'author'>;
};
