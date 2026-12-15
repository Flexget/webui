import fetchMock from 'fetch-mock';
import { Method, request } from 'utils/fetch';

const originalFetch = Object.getOwnPropertyDescriptor(globalThis, 'fetch');

const mockFetchStub = (response: Partial<Response>) => {
  Object.defineProperty(globalThis, 'fetch', {
    configurable: true,
    value: jest.fn().mockResolvedValue(response),
  });
};

describe('utils/fetch', () => {
  afterEach(() => {
    fetchMock.reset();
    if (originalFetch) {
      Object.defineProperty(globalThis, 'fetch', originalFetch);
    } else {
      Reflect.deleteProperty(globalThis, 'fetch');
    }
  });

  it('falls back to status text when the error response is HTML', async () => {
    fetchMock.get('/api/resource', {
      status: 504,
      body: '<html><body>Gateway timeout</body></html>',
      headers: { 'content-type': 'text/html; charset=utf-8' },
    });

    const response = await request<unknown>('/api/resource', Method.Get, undefined);

    expect(response).toMatchObject({
      ok: false,
      error: { message: 'Gateway Timeout', status: 504 },
    });
  });

  it('preserves a short plain-text error message', async () => {
    const body = 'Service temporarily unavailable';
    fetchMock.get('/api/resource', {
      status: 503,
      body,
      headers: { 'content-type': 'text/plain; charset=utf-8' },
    });

    const response = await request<unknown>('/api/resource', Method.Get, undefined);

    expect(response).toMatchObject({
      ok: false,
      error: { message: body, status: 503 },
    });
  });

  it('falls back to status text when a plain-text error body exceeds 200 characters', async () => {
    fetchMock.get('/api/resource', {
      status: 503,
      body: 'x'.repeat(201),
      headers: { 'content-type': 'text/plain' },
    });

    const response = await request<unknown>('/api/resource', Method.Get, undefined);

    expect(response).toMatchObject({
      ok: false,
      error: { message: 'Service Unavailable', status: 503 },
    });
  });

  it('falls back to status text when invalid JSON has a non-plain-text content type', async () => {
    fetchMock.get('/api/resource', {
      status: 502,
      body: 'not valid json',
      headers: { 'content-type': 'application/json' },
    });

    const response = await request<unknown>('/api/resource', Method.Get, undefined);

    expect(response).toMatchObject({
      ok: false,
      error: { message: 'Bad Gateway', status: 502 },
    });
  });

  it('falls back to the status text when a non-JSON error has an empty body', async () => {
    fetchMock.get('/api/resource', {
      status: 502,
      body: '   ',
      headers: { 'content-type': 'text/plain' },
    });

    const response = await request<unknown>('/api/resource', Method.Get, undefined);

    expect(response).toMatchObject({
      ok: false,
      error: { message: 'Bad Gateway', status: 502 },
    });
  });

  it('falls back to the status text when reading the error body rejects', async () => {
    mockFetchStub({
      ok: false,
      status: 502,
      statusText: 'Bad Gateway',
      headers: new Headers({ 'content-type': 'text/plain' }),
      text: async () => {
        throw new Error('Body read failed');
      },
    });

    const response = await request<unknown>('/api/resource', Method.Get, undefined);

    expect(response).toMatchObject({
      ok: false,
      error: { message: 'Bad Gateway', status: 502 },
    });
  });

  it('uses the default error message when the body and status text are empty', async () => {
    mockFetchStub({
      ok: false,
      status: 500,
      statusText: '',
      headers: new Headers(),
      text: async () => '',
    });

    const response = await request<unknown>('/api/resource', Method.Get, undefined);

    expect(response).toMatchObject({
      ok: false,
      error: { message: 'Error', status: 500 },
    });
  });

  it('prefers the message from a JSON error response', async () => {
    fetchMock.get('/api/resource', {
      status: 404,
      body: { message: 'Not found' },
    });

    const response = await request<unknown>('/api/resource', Method.Get, undefined);

    expect(response).toMatchObject({
      ok: false,
      error: { message: 'Not found', status: 404 },
    });
  });

  it('falls back to status text when a JSON error has an empty message', async () => {
    fetchMock.get('/api/resource', {
      status: 400,
      body: { message: '' },
    });

    const response = await request<unknown>('/api/resource', Method.Get, undefined);

    expect(response).toMatchObject({
      ok: false,
      error: { message: 'Bad Request', status: 400 },
    });
  });

  it('camelizes JSON payloads on successful responses', async () => {
    fetchMock.get('/api/resource', {
      status: 200,
      body: { snake_case: 'value' },
    });

    const response = await request<{ snakeCase: string }>('/api/resource', Method.Get, undefined);

    expect(response).toMatchObject({
      ok: true,
      data: { snakeCase: 'value' },
    });
  });
});
