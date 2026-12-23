import { afterEach, describe, expect, it, vi } from 'vitest';
import { extractLangflowReply, queryLangflow } from '../langflowAdapter';

const ORIGINAL_ENV = { ...process.env };

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('extractLangflowReply', () => {
  it('returns the final non-empty text across multiple outputs when earlier outputs are empty', () => {
    const payload = {
      outputs: [
        {
          outputs: [
            { results: { message: { text: '   ' } } },
            { results: { message: { text: '' } } },
            {
              results: {
                message: {
                  text: '  Kualitas udara sedang. Jalan pagi 30 menit relatif aman.  ',
                },
              },
            },
          ],
        },
      ],
    };

    expect(extractLangflowReply(payload)).toBe(
      'Kualitas udara sedang. Jalan pagi 30 menit relatif aman.'
    );
  });

  it('prefers the last non-empty output when multiple Chat Outputs are populated', () => {
    const payload = {
      outputs: [
        {
          outputs: [
            { results: { message: { text: 'Output pertama' } } },
          ],
        },
        {
          outputs: [
            { results: { message: { text: 'Jawaban akhir NapasAman' } } },
            { results: { message: { text: '\n\t' } } },
          ],
        },
      ],
    };

    expect(extractLangflowReply(payload)).toBe('Jawaban akhir NapasAman');
  });

  it('supports messages[].message and outputs.message.text fallbacks', () => {
    const payloadFromMessages = {
      outputs: [
        {
          outputs: [
            {
              messages: [{ message: 'Pesan awal' }, { message: '  Pesan fallback  ' }],
            },
          ],
        },
      ],
    };
    expect(extractLangflowReply(payloadFromMessages)).toBe('Pesan fallback');

    const payloadFromNestedOutputs = {
      outputs: [
        {
          outputs: {
            message: {
              text: '  Dari outputs.message.text  ',
            },
          },
        },
      ],
    };
    expect(extractLangflowReply(payloadFromNestedOutputs)).toBe(
      'Dari outputs.message.text'
    );
  });

  it('returns null for empty, null, or malformed payloads', () => {
    expect(extractLangflowReply(null)).toBeNull();
    expect(extractLangflowReply(undefined)).toBeNull();
    expect(extractLangflowReply({})).toBeNull();
    expect(extractLangflowReply({ outputs: [] })).toBeNull();
    expect(
      extractLangflowReply({
        outputs: [{ outputs: [{ results: { message: { text: '   ' } } }] }],
      })
    ).toBeNull();
  });
});

describe('queryLangflow', () => {
  it('returns not_configured when required env vars are missing', async () => {
    delete process.env.LANGFLOW_BASE_URL;
    delete process.env.LANGFLOW_FLOW_ID;
    delete process.env.LANGFLOW_API_KEY;

    const result = await queryLangflow('Halo', 'session-1');
    expect(result).toEqual({ ok: false, code: 'not_configured' });
  });

  it('sends expected POST request and returns reply on success', async () => {
    process.env.LANGFLOW_BASE_URL = 'https://langflow.example.com/';
    process.env.LANGFLOW_FLOW_ID = 'flow-123';
    process.env.LANGFLOW_API_KEY = 'secret-key';

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        outputs: [
          {
            outputs: [
              { results: { message: { text: 'Udara saat ini kategori Baik.' } } },
            ],
          },
        ],
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await queryLangflow('Aman jalan pagi?', 'sess-abc');

    expect(result).toEqual({
      ok: true,
      reply: 'Udara saat ini kategori Baik.',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://langflow.example.com/api/v1/run/flow-123',
      expect.objectContaining({
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': 'secret-key',
        },
        body: JSON.stringify({
          input_value: 'Aman jalan pagi?',
          input_type: 'chat',
          output_type: 'chat',
          session_id: 'sess-abc',
          stream: false,
        }),
      })
    );
  });

  it('returns upstream_error when response is not ok or JSON fails', async () => {
    process.env.LANGFLOW_BASE_URL = 'https://langflow.example.com';
    process.env.LANGFLOW_FLOW_ID = 'flow-123';
    process.env.LANGFLOW_API_KEY = 'secret-key';

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
      })
    );

    expect(await queryLangflow('Halo', 'sess-1')).toEqual({
      ok: false,
      code: 'upstream_error',
    });
  });

  it('returns empty_reply when upstream returns no message text', async () => {
    process.env.LANGFLOW_BASE_URL = 'https://langflow.example.com';
    process.env.LANGFLOW_FLOW_ID = 'flow-123';
    process.env.LANGFLOW_API_KEY = 'secret-key';

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ outputs: [] }),
      })
    );

    expect(await queryLangflow('Halo', 'sess-1')).toEqual({
      ok: false,
      code: 'empty_reply',
    });
  });

  it('returns timeout when fetch aborts', async () => {
    process.env.LANGFLOW_BASE_URL = 'https://langflow.example.com';
    process.env.LANGFLOW_FLOW_ID = 'flow-123';
    process.env.LANGFLOW_API_KEY = 'secret-key';

    const abortError = new Error('The operation was aborted');
    abortError.name = 'AbortError';

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(abortError));

    expect(await queryLangflow('Halo', 'sess-1')).toEqual({
      ok: false,
      code: 'timeout',
    });
  });
});
