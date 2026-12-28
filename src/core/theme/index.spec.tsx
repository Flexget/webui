import { act, renderHook } from '@testing-library/react';
import { useContainer } from 'unstated-next';
import { ThemeContainer } from './index';

const renderTheme = () =>
  renderHook(() => useContainer(ThemeContainer), { wrapper: ThemeContainer.Provider });

describe('ThemeContainer', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    localStorage.clear();
  });

  it('keeps the selected mode across remounts', () => {
    let view = renderTheme();
    expect(view.result.current[0]).toBe('light');
    act(() => view.result.current[1]());
    view.unmount();

    view = renderTheme();
    expect(view.result.current[0]).toBe('dark');
    act(() => view.result.current[1]());
    view.unmount();

    expect(renderTheme().result.current[0]).toBe('light');
  });

  it('ignores invalid saved modes', () => {
    localStorage.setItem('flexget.theme', 'unknown');
    expect(renderTheme().result.current[0]).toBe('light');
  });

  it('still toggles when browser storage is unavailable', () => {
    const denied = () => {
      throw new DOMException('Storage disabled', 'SecurityError');
    };
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(denied);
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(denied);

    const { result } = renderTheme();
    expect(result.current[0]).toBe('light');
    act(() => result.current[1]());
    expect(result.current[0]).toBe('dark');
  });
});
