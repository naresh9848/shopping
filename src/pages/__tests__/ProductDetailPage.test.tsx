import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import ProductDetailPage from '@/pages/ProductDetailPage';
import { catalogApi } from '@/api/endpoints';
import { renderWithProviders } from '@/test/utils';
import type { ProductDetailResponse } from '@/types/api';

vi.mock('@/api/endpoints', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/api/endpoints')>();
  return {
    ...actual,
    catalogApi: { ...actual.catalogApi, product: vi.fn(), related: vi.fn() },
  };
});

const PRODUCT: ProductDetailResponse = {
  id: 42,
  name: 'Bloom Midi Dress',
  slug: 'bloom-midi-dress',
  sku: 'VV-WOM-42',
  shortDescription: 'Floral wrap midi dress.',
  description: 'A flowy floral wrap dress.',
  categoryId: 2,
  categoryName: 'Kurtis',
  categorySlug: 'kurtis',
  brandId: 1,
  brandName: 'Aurel',
  brandSlug: 'aurel',
  price: 2999,
  discountPrice: 2249,
  sellingPrice: 2249,
  discountPercent: 25,
  taxPercentage: 5,
  status: 'ACTIVE',
  featured: true,
  ratingAverage: 4.5,
  ratingCount: 12,
  availableStock: 20,
  reservedStock: 0,
  soldStock: 3,
  lowStockThreshold: 5,
  stockStatus: 'IN_STOCK',
  images: [
    { id: 1, url: '/images/demo/products/bloom-midi-dress-rose-1.svg', altText: 'Rose front', color: 'Rose', sortOrder: 0, primary: true },
    { id: 2, url: '/images/demo/products/bloom-midi-dress-rose-2.svg', altText: 'Rose detail', color: 'Rose', sortOrder: 1, primary: false },
    { id: 3, url: '/images/demo/products/bloom-midi-dress-teal-1.svg', altText: 'Teal front', color: 'Teal', sortOrder: 2, primary: false },
    { id: 4, url: '/images/demo/products/bloom-midi-dress-teal-2.svg', altText: 'Teal detail', color: 'Teal', sortOrder: 3, primary: false },
  ],
  sizes: [
    { id: 11, type: 'SIZE', value: 'S', hexCode: null, priceAdjustment: 0, sortOrder: 0 },
    { id: 12, type: 'SIZE', value: 'M', hexCode: null, priceAdjustment: 0, sortOrder: 1 },
  ],
  colors: [
    { id: 21, type: 'COLOR', value: 'Rose', hexCode: '#C65B7C', priceAdjustment: 0, sortOrder: 0 },
    { id: 22, type: 'COLOR', value: 'Teal', hexCode: '#14807E', priceAdjustment: 0, sortOrder: 1 },
  ],
  attributes: [],
  createdAt: '2026-01-10T09:00:00Z',
  updatedAt: '2026-01-12T09:00:00Z',
};

function renderProduct() {
  return renderWithProviders(
    <Routes>
      <Route path="/products/:slug" element={<ProductDetailPage />} />
    </Routes>,
    { route: '/products/bloom-midi-dress' },
  );
}

describe('ProductDetailPage colour gallery', () => {
  beforeEach(() => {
    vi.mocked(catalogApi.product).mockResolvedValue(PRODUCT);
    vi.mocked(catalogApi.related).mockResolvedValue([]);
  });

  /** The large active slide (thumbnail images repeat the same alt text). */
  const mainImage = (name: string) => {
    const gallery = screen.getByRole('group', { name: 'Bloom Midi Dress image gallery' });
    return within(gallery).getByRole('img', { name });
  };

  it('shows all photos until a colour is picked, then filters the carousel to that colour', async () => {
    renderProduct();
    expect(await screen.findByRole('heading', { name: 'Bloom Midi Dress' })).toBeInTheDocument();

    // No colour picked — every product photo is available in the gallery.
    expect(screen.getAllByRole('button', { name: /^View image \d+$/ })).toHaveLength(4);
    expect(mainImage('Rose front')).toBeInTheDocument();

    const rose = screen.getByRole('button', { name: 'Colour Rose' });
    const teal = screen.getByRole('button', { name: 'Colour Teal' });
    fireEvent.click(rose);
    expect(rose).toHaveAttribute('aria-pressed', 'true');
    expect(teal).toHaveAttribute('aria-pressed', 'false');

    // Carousel now shows only the two Rose photos.
    expect(screen.getAllByRole('button', { name: /^View image \d+$/ })).toHaveLength(2);
    expect(mainImage('Rose front')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Next image' }));
    expect(mainImage('Rose detail')).toBeInTheDocument();

    // Switching colour resets the active slide and shows the Teal set.
    fireEvent.click(teal);
    expect(teal).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getAllByRole('button', { name: /^View image \d+$/ })).toHaveLength(2);
    expect(mainImage('Teal front')).toBeInTheDocument();

    // Previous wraps around to the last photo of the selected colour.
    fireEvent.click(screen.getByRole('button', { name: 'Previous image' }));
    expect(mainImage('Teal detail')).toBeInTheDocument();

    // Picking a photo thumbnail updates the main image.
    fireEvent.click(screen.getByRole('button', { name: 'View image 1' }));
    await waitFor(() => expect(mainImage('Teal front')).toBeInTheDocument());
  });

  it('shows the selected colour name as a rounded, filled swatch pill', async () => {
    renderProduct();
    const rose = await screen.findByRole('button', { name: 'Colour Rose' });
    expect(rose).toHaveTextContent('Rose');
    expect(rose).toHaveStyle({ backgroundColor: 'rgb(198, 91, 124)' });
    const teal = screen.getByRole('button', { name: 'Colour Teal' });
    expect(teal).toHaveStyle({ backgroundColor: 'rgb(20, 128, 126)' });
  });
});
