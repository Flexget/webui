import { act, renderHook } from '@testing-library/react';
import { AuthContainer } from 'core/auth/hooks';
import { useFlexgetAPI } from './index';

describe('core/api', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    delete (global as { fetch?: typeof fetch }).fetch;
  });

  it('exposes network errors in the request state', async () => {
    const networkError = new TypeError('Failed to fetch');

    global.fetch = jest.fn().mockRejectedValueOnce(networkError);

    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <AuthContainer.Provider>{children}</AuthContainer.Provider>
    );

    const { result } = renderHook(() => useFlexgetAPI('/test'), { wrapper });

    await act(async () => {
      await result.current[1]();
    });

    expect(result.current[0].error).toBe(networkError);
    expect(result.current[0].loading).toBe(false);
  });
});
