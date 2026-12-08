import { publicApiUrl } from './public-api-url';

describe('publicApiUrl', () => {
  it('uses PUBLIC_API_URL without a trailing slash', () => {
    expect(publicApiUrl({ PUBLIC_API_URL: 'https://api.home-ez.app/' })).toBe(
      'https://api.home-ez.app',
    );
  });

  it('falls back to localhost with the server port', () => {
    expect(publicApiUrl({ PORT: '4000' })).toBe('http://localhost:4000');
    expect(publicApiUrl({})).toBe('http://localhost:3001');
  });
});
