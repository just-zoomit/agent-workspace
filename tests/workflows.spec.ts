import { expect, test, type Page } from '@playwright/test';
import type { editor } from 'monaco-editor';

async function replaceMdx(page: Page, source: string) {
  await page.evaluate(value => {
    const monaco = (window as Window & { monaco?: { editor: typeof editor } }).monaco;
    const instance = monaco?.editor.getEditors()[0];
    const model = instance?.getModel();
    if (!instance || !model) throw new Error('The Monaco editor is unavailable.');
    instance.focus();
    instance.executeEdits('playwright', [{ range: model.getFullModelRange(), text: value }]);
  }, source);
}

test('discover, navigate and explore the tutorial with the reader position intact', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Open workspace' }).click();
  const reader = page.locator('.reader-scroll');
  const workspace = page.getByRole('complementary', { name: 'Exploration workspace' });
  await expect(workspace).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Introduction to agent harnesses' })).toBeVisible();
  await expect(page.getByText('Recording placeholder', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Choosing your development stack' }).click();
  await expect(page).toHaveURL(/#stack$/);
  await page.getByRole('button', { name: 'Explore pnpm test' }).click();
  const palette = page.getByRole('dialog', { name: 'Actions for pnpm test' });
  await expect(palette.getByRole('button', { name: 'Troubleshoot' })).toBeVisible();
  await expect(palette.getByRole('button', { name: 'Execute' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(palette).toBeHidden();

  await page.getByRole('button', { name: 'Open comparison' }).click();
  await expect(workspace.getByRole('heading', { name: 'Engineering Decision Lab' })).toBeVisible();
  await expect(workspace.getByRole('columnheader', { name: 'Python' })).toBeVisible();
  const separator = page.getByRole('separator');
  const before = (await separator.boundingBox())?.x ?? 0;
  await separator.focus();
  await page.keyboard.press('ArrowLeft');
  await expect.poll(async () => (await separator.boundingBox())?.x).toBeLessThan(before);
  await reader.evaluate(element => { element.scrollTop = 80; });
  const scroll = await reader.evaluate(element => element.scrollTop);
  await workspace.getByRole('button', { name: 'Maximize workspace' }).click();
  await expect(workspace.getByRole('button', { name: 'Restore workspace' })).toBeVisible();
  await workspace.getByRole('button', { name: 'Restore workspace' }).click();
  await expect.poll(() => reader.evaluate(element => element.scrollTop)).toBe(scroll);
  await workspace.getByRole('textbox', { name: 'Follow-up question' }).fill('How should I measure latency?');
  await workspace.getByRole('button', { name: 'Send follow-up' }).click();
  await expect(workspace.getByText('For your question', { exact: false })).toBeVisible();
  await workspace.getByRole('button', { name: 'Collapse workspace' }).click();
  await expect(workspace).toBeHidden();
  await expect(page).toHaveURL(/#stack$/);
  await page.getByRole('button', { name: 'Use dark theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('remix, edit actual MDX, validate, insert components, reorder and reload a local draft', async ({ page }) => {
  await page.goto('/workspace/agent-harness');
  await page.getByRole('button', { name: 'Remix', exact: true }).click();
  await expect(page).toHaveURL(/\/studio\/.+\/edit$/);
  await expect(page.getByText(/Remixed from/)).toContainText('Agent Workspace, v0.1.0');
  await page.getByLabel('Title', { exact: true }).fill('My harness workshop');
  await page.getByRole('button', { name: 'Add section' }).click();
  await page.getByLabel('Section title').fill('My notes');
  await page.getByRole('button', { name: 'Move section up' }).click();
  const editor = page.getByRole('textbox', { name: 'MDX source' });
  await expect(editor).toBeVisible();
  await replaceMdx(page, '# My notes\n\nActual preview.');
  const preview = page.getByRole('region', { name: 'Rendered preview' });
  await expect(preview.getByRole('heading', { name: 'My notes' })).toBeVisible();
  await expect(preview.getByText('Actual preview.')).toBeVisible();
  await page.getByLabel('Insert component').selectOption('Checkpoint');
  await expect(preview.getByText('Who enforces policy?')).toBeVisible();
  await replaceMdx(page, '<Explore topic={String("unsafe")} />');
  await expect(preview.getByRole('alert')).toContainText('literal values');
  await replaceMdx(page, '# Persisted section');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export MDX' }).click();
  expect((await downloadPromise).suggestedFilename()).toBe('my-notes.mdx');
  expect((await page.reload())?.status()).toBe(200);
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('My harness workshop');
  await page.getByRole('button', { name: /My notes/ }).click();
  await expect(preview.getByRole('heading', { name: 'Persisted section' })).toBeVisible();
  await page.goto('/workspace/agent-harness');
  await expect(page.getByRole('heading', { name: 'Understanding AI Agent Harnesses' })).toBeVisible();
});

test('filter discovery and save a workspace to the local library', async ({ page }) => {
  await page.goto('/explore');
  await page.getByLabel('Technology').selectOption('Reliability');
  const result = page.getByRole('article');
  await expect(result).toHaveCount(1);
  await expect(result.getByRole('link', { name: 'Making Tool Calls Safe to Retry' })).toBeVisible();
  await result.getByRole('button', { name: 'Save workspace' }).click();
  await page.getByRole('link', { name: 'My library' }).click();
  await expect(page.getByRole('article')).toHaveCount(1);
  await page.getByRole('link', { name: 'Mara Lin' }).click();
  await page.getByRole('button', { name: 'Follow creator' }).click();
  await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Following' }).click();
  await expect(page.getByRole('article').getByRole('link', { name: 'Making Tool Calls Safe to Retry' })).toBeVisible();
});

test('open and close a contextual exploration on a narrow viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/workspace/agent-harness#introduction');
  const trigger = page.getByRole('button', { name: 'Explore Introduction to agent harnesses' });
  await trigger.click();
  const dialog = page.getByRole('dialog');
  const bounds = await dialog.boundingBox();
  expect(bounds?.x).toBeGreaterThanOrEqual(0);
  expect((bounds?.x ?? 0) + (bounds?.width ?? 0)).toBeLessThanOrEqual(390);
  await dialog.getByRole('button', { name: 'Explain', exact: true }).click();
  const workspace = page.getByRole('complementary', { name: 'Exploration workspace' });
  await expect(workspace.getByText('Seeded exploration')).toBeVisible();
  await workspace.getByRole('button', { name: 'Collapse workspace' }).click();
  await expect(workspace).toBeHidden();
  await expect(trigger).toBeVisible();
});
