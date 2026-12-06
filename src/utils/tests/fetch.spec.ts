import { Method, request } from 'utils/fetch';

const originalFetch = Object.getOwnPropertyDescriptor(globalThis, 'fetch');

const createResponse = (body: string, status: number, statusText: string): Response =>
  ({
    ok: status >= 200 && status < 300,
    status,
    statusText,
    clone: () => ({ text: async () => body }),
    json: async () => JSON.parse(body),
  }) as Response;

const mockFetchResponse = (response: Response) => {
  Object.defineProperty(globalThis, 'fetch', {
    configurable: true,
    value: jest.fn().mockResolvedValue(response),
  });
};

describe('utils/fetch', () => {
  afterEach(() => {
    if (originalFetch) {
      Object.defineProperty(globalThis, 'fetch', originalFetch);
    } else {
      Reflect.deleteProperty(globalThis, 'fetch');
    }
  });

  it('uses the raw body as the error message when the response is not JSON', async () => {
    const body = '<html><body>Gateway timeout</body></html>';
    mockFetchResponse(createResponse(body, 504, 'Gateway Timeout'));

    const response = await request<unknown>('/api/resource', Method.Get, undefined);

    expect(response).toMatchObject({
      ok: false,
      error: { message: body, status: 504 },
    });
  });

  it('preserves a plain-text error message', async () => {
    const body = 'Service temporarily unavailable';
    mockFetchResponse(createResponse(body, 503, 'Service Unavailable'));

    const response = await request<unknown>('/api/resource', Method.Get, undefined);

    expect(response).toMatchObject({
      ok: false,
      error: { message: body, status: 503 },
    });
  });

  it('falls back to the status text when a non-JSON error has an empty body', async () => {
    mockFetchResponse(createResponse('', 502, 'Bad Gateway'));

    const response = await request<unknown>('/api/resource', Method.Get, undefined);

    expect(response).toMatchObject({
      ok: false,
      error: { message: 'Bad Gateway' },
    });
  });

  it('uses the default error message when the body and status text are empty', async () => {
    mockFetchResponse(createResponse('', 500, ''));

    const response = await request<unknown>('/api/resource', Method.Get, undefined);

    expect(response).toMatchObject({
      ok: false,
      error: { message: 'Error' },
    });
  });

  it('prefers the message from a JSON error response', async () => {
    mockFetchResponse(createResponse(JSON.stringify({ message: 'Not found' }), 404, 'Not Found'));

    const response = await request<unknown>('/api/resource', Method.Get, undefined);

    expect(response).toMatchObject({
      ok: false,
      error: { message: 'Not found', status: 404 },
    });
  });
});
