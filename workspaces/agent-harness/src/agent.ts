type Decision = { answer: string } | { tool: string; args: unknown };
type Observation = { tool: string; result: unknown };

export async function runAgent(
  decide: (history: Observation[], signal: AbortSignal) => Promise<Decision>,
  dispatch: (name: string, args: unknown, signal: AbortSignal) => Promise<unknown>,
  signal: AbortSignal,
  maxTurns = 6,
) {
  const history: Observation[] = [];

  for (let turn = 0; turn < maxTurns; turn += 1) {
    signal.throwIfAborted();
    const decision = await decide([...history], signal);
    signal.throwIfAborted();

    if ('answer' in decision) {
      return { status: 'answered', answer: decision.answer } as const;
    }

    const result = await dispatch(decision.tool, decision.args, signal);
    history.push({ tool: decision.tool, result });
  }

  return { status: 'turn-limit' } as const;
}
