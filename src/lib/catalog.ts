import { loadWorkspace } from './workspaces';

export const workspaceIds = ['agent-harness', 'reliable-tool-calls'] as const;

export function loadCatalog() {
  return workspaceIds.map(loadWorkspace);
}
