export type LangflowErrorCode =
  | 'not_configured'
  | 'timeout'
  | 'upstream_error'
  | 'empty_reply';

export type LangflowResult =
  | { ok: true; reply: string }
  | { ok: false; code: LangflowErrorCode };

export class LangflowConfigError extends Error {
  readonly code = 'not_configured' as const;

  constructor(message = 'Langflow configuration is missing.') {
    super(message);
    this.name = 'LangflowConfigError';
  }
}

const LANGFLOW_TIMEOUT_MS = 90_000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function pushIfNonEmpty(target: string[], value: unknown): void {
  if (typeof value !== 'string') return;
  const trimmed = value.trim();
  if (trimmed.length > 0) {
    target.push(trimmed);
  }
}

function collectTextsFromItem(item: unknown, collected: string[]): void {
  if (!isRecord(item)) return;

  if (isRecord(item.results) && isRecord(item.results.message)) {
    pushIfNonEmpty(collected, item.results.message.text);
  }

  if (isRecord(item.outputs) && isRecord(item.outputs.message)) {
    pushIfNonEmpty(collected, item.outputs.message.text);
  }

  if (Array.isArray(item.messages)) {
    for (const msg of item.messages) {
      if (!isRecord(msg)) continue;
      if (typeof msg.message === 'string') {
        pushIfNonEmpty(collected, msg.message);
      } else if (typeof msg.text === 'string') {
        pushIfNonEmpty(collected, msg.text);
      }
    }
  }
}

/**
 * Traverses Langflow's `outputs[].outputs[]` structure and returns the final
 * non-empty trimmed reply text, or `null` if none is found.
 */
export function extractLangflowReply(payload: unknown): string | null {
  if (!isRecord(payload) || !Array.isArray(payload.outputs)) {
    return null;
  }

  const collected: string[] = [];

  for (const outer of payload.outputs) {
    if (!isRecord(outer)) continue;

    if (Array.isArray(outer.outputs)) {
      for (const inner of outer.outputs) {
        collectTextsFromItem(inner, collected);
      }
    } else {
      collectTextsFromItem(outer, collected);
    }
  }

  return collected.length > 0 ? collected[collected.length - 1] : null;
}

export async function queryLangflow(
  message: string,
  sessionId: string
): Promise<LangflowResult> {
  const baseUrl = process.env.LANGFLOW_BASE_URL?.trim();
  const flowId = process.env.LANGFLOW_FLOW_ID?.trim();
  const apiKey = process.env.LANGFLOW_API_KEY?.trim();

  if (!baseUrl || !flowId || !apiKey) {
    return { ok: false, code: 'not_configured' };
  }

  const normalizedBaseUrl = baseUrl.replace(/\/+$/, '');
  const endpoint = `${normalizedBaseUrl}/api/v1/run/${encodeURIComponent(flowId)}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), LANGFLOW_TIMEOUT_MS);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
      },
      body: JSON.stringify({
        input_value: message,
        input_type: 'chat',
        output_type: 'chat',
        session_id: sessionId,
        stream: false,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      return { ok: false, code: 'upstream_error' };
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      return { ok: false, code: 'upstream_error' };
    }

    const reply = extractLangflowReply(payload);
    if (!reply) {
      return { ok: false, code: 'empty_reply' };
    }

    return { ok: true, reply };
  } catch (error) {
    if (
      controller.signal.aborted ||
      (error instanceof Error && error.name === 'AbortError')
    ) {
      return { ok: false, code: 'timeout' };
    }
    return { ok: false, code: 'upstream_error' };
  } finally {
    clearTimeout(timeoutId);
  }
}
