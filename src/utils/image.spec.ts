import { getCachedUrl } from './image';

describe('utils/image', () => {
  it('encodes the remote url so its own query string survives', () => {
    expect(getCachedUrl('http://example.com/a.jpg?w=1&h=2')).toBe(
      '/api/cached?url=http%3A%2F%2Fexample.com%2Fa.jpg%3Fw%3D1%26h%3D2',
    );
  });
});
