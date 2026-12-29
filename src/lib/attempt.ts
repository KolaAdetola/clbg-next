/** Runs a server action from a form. When the site cannot be reached the form gets a message to show, instead of an error that would replace the whole page and lose what was typed. */
export async function attempt<R extends { ok: boolean; error?: string }>(fn: () => Promise<R>): Promise<R | { ok: false; error: string }> {
  try { return await fn() } catch { return { ok: false, error: 'That did not go through. Check your connection and try again.' } }
}
