import { act, renderHook } from '@testing-library/react';
import fetchMock from 'fetch-mock';
import { BaseProviders } from 'utils/tests';
import { useFlexgetAPI } from './index';

const renderAPI = () => renderHook(() => useFlexgetAPI('/test'), { wrapper: BaseProviders });

describe('core/api', () => {
  afterEach(() => {
    fetchMock.reset();
  });

  it('exposes network errors in the request state', async () => {
    const networkError = new TypeError('Failed to fetch');
    fetchMock.get('/api/test', { throws: networkError });
    const { result } = renderAPI();

    await act(async () => {
      await result.current[1]();
    });

    expect(result.current[0].error).toBe(networkError);
    expect(result.current[0].loading).toBe(false);
  });

  it('ignores aborted requests', async () => {
    fetchMock.get('/api/test', { throws: new DOMException('aborted', 'AbortError') });
    const { result } = renderAPI();

    await act(async () => {
      await result.current[1]();
    });

    expect(result.current[0].error).toBeUndefined();
    expect(result.current[0].loading).toBe(false);
  });

  it('clears a previous error after a successful retry', async () => {
    fetchMock.getOnce('/api/test', { throws: new TypeError('Failed to fetch') });
    const { result } = renderAPI();

    await act(async () => {
      await result.current[1]();
    });
    expect(result.current[0].error).toBeDefined();

    fetchMock.get('/api/test', {}, { overwriteRoutes: true });
    await act(async () => {
      await result.current[1]();
    });

    expect(result.current[0].error).toBeUndefined();
  });
});
