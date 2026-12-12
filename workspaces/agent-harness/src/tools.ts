import { z } from 'zod';

const lookupArgs = z.strictObject({ id: z.string().min(1) });

export function lookupTool(
  records: ReadonlyMap<string, string>,
  canRead: (id: string) => boolean,
  name: string,
  args: unknown,
) {
  if (name !== 'lookup') return { status: 'unknown_tool' };
  const parsed = lookupArgs.safeParse(args);
  if (!parsed.success) return { status: 'invalid_arguments' };

  const { id } = parsed.data;
  if (!canRead(id)) return { status: 'forbidden' };
  const record = records.get(id);
  return record === undefined
    ? { status: 'missing' }
    : { status: 'ok', record };
}
