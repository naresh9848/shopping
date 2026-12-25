import { describe, expect, it, vi } from 'vitest';
import { isRemoteImage, PLACEHOLDER_IMAGE, resolveImageUrl } from '@/lib/images';

describe('image helpers', () => {
  it('falls back to the placeholder for empty values', () => {
    expect(resolveImageUrl(null)).toBe(PLACEHOLDER_IMAGE);
    expect(resolveImageUrl(undefined)).toBe(PLACEHOLDER_IMAGE);
    expect(resolveImageUrl('   ')).toBe(PLACEHOLDER_IMAGE);
  });

  it('keeps absolute, data and root-relative URLs intact', () => {
    expect(resolveImageUrl('https://res.cloudinary.com/demo/image.jpg')).toBe(
      'https://res.cloudinary.com/demo/image.jpg',
    );
    expect(resolveImageUrl('data:image/png;base64,abc')).toBe('data:image/png;base64,abc');
    expect(resolveImageUrl('/uploads/file.png')).toBe('/uploads/file.png');
    expect(resolveImageUrl('/images/demo/sarees.svg')).toBe('/images/demo/sarees.svg');
  });

  it('prefixes relative paths with a leading slash and trims whitespace', () => {
    expect(resolveImageUrl('uploads/file.png')).toBe('/uploads/file.png');
    expect(resolveImageUrl('  /images/demo/sarees.svg  ')).toBe('/images/demo/sarees.svg');
  });

  it('prefixes /uploads/ paths with the API base URL when configured', () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://vv-boutique-api.onrender.com');
    expect(resolveImageUrl('/uploads/file.png')).toBe(
      'https://vv-boutique-api.onrender.com/uploads/file.png',
    );
    expect(resolveImageUrl('uploads/file.png')).toBe(
      'https://vv-boutique-api.onrender.com/uploads/file.png',
    );
    vi.unstubAllEnvs();
  });

  it('detects remote images only', () => {
    expect(isRemoteImage('https://cdn.example.com/a.png')).toBe(true);
    expect(isRemoteImage('http://cdn.example.com/a.png')).toBe(true);
    expect(isRemoteImage('/uploads/a.png')).toBe(false);
    expect(isRemoteImage(null)).toBe(false);
  });
});
