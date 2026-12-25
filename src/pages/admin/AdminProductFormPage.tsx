import { useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
  Chip,
  Divider,
  FormControl,
  FormControlLabel,
  Grid,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import StarIcon from '@mui/icons-material/Star';
import StarBorderIcon from '@mui/icons-material/StarBorder';
import { adminApi } from '@/api/endpoints';
import { useToast } from '@/components/common/ToastProvider';
import { getErrorMessage } from '@/lib/errors';
import { formatPrice } from '@/lib/format';
import { resolveImageUrl } from '@/lib/images';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import ImageUrlField from '@/components/admin/ImageUrlField';
import LoadingState from '@/components/common/LoadingState';
import ErrorState from '@/components/common/ErrorState';
import type { ProductRequest, ProductStatus, VariantType } from '@/types/api';

interface ImageDraft {
  url: string;
  altText: string;
  /** Colour option this image belongs to; empty string means shared across all colours. */
  color: string;
  primary: boolean;
}

interface ColorDraft {
  value: string;
  hexCode: string;
  priceAdjustment: string;
}

interface SizeDraft {
  value: string;
  priceAdjustment: string;
}

interface AttributeDraft {
  name: string;
  value: string;
}

export default function AdminProductFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = !!id;
  const productId = id && /^\d+$/.test(id) ? Number(id) : null;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { notify } = useToast();

  const categories = useQuery({ queryKey: ['admin', 'categories'], queryFn: adminApi.categories });
  const brands = useQuery({ queryKey: ['admin', 'brands'], queryFn: adminApi.brands });
  const existing = useQuery({
    queryKey: ['admin', 'product', productId],
    queryFn: () => adminApi.product(productId as number),
    enabled: isEdit && productId != null,
  });

  // Core fields
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [brandId, setBrandId] = useState('');
  const [price, setPrice] = useState('');
  const [discountPrice, setDiscountPrice] = useState('');
  const [taxPercentage, setTaxPercentage] = useState('18');
  const [status, setStatus] = useState<ProductStatus>('ACTIVE');
  const [featured, setFeatured] = useState(false);
  const [lowStockThreshold, setLowStockThreshold] = useState('5');
  const [initialStock, setInitialStock] = useState('0');

  // Nested collections
  const [images, setImages] = useState<ImageDraft[]>([]);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [newImageColor, setNewImageColor] = useState('');
  const [sizes, setSizes] = useState<SizeDraft[]>([]);
  const [colors, setColors] = useState<ColorDraft[]>([]);
  const [attributes, setAttributes] = useState<AttributeDraft[]>([]);

  const [hydratedFor, setHydratedFor] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const product = existing.data;
    if (!isEdit || !product || hydratedFor === product.id) return;
    setHydratedFor(product.id);
    setName(product.name);
    setSku(product.sku);
    setShortDescription(product.shortDescription ?? '');
    setDescription(product.description ?? '');
    setCategoryId(String(product.categoryId));
    setBrandId(product.brandId ? String(product.brandId) : '');
    setPrice(String(product.price));
    setDiscountPrice(product.discountPrice != null ? String(product.discountPrice) : '');
    setTaxPercentage(String(product.taxPercentage));
    setStatus(product.status);
    setFeatured(product.featured);
    setLowStockThreshold(String(product.lowStockThreshold));
    setImages(product.images.map((img) => ({ url: img.url, altText: img.altText ?? '', color: img.color ?? '', primary: img.primary })));
    setNewImageColor('');
    setSizes(product.sizes.map((v) => ({ value: v.value, priceAdjustment: v.priceAdjustment ? String(v.priceAdjustment) : '' })));
    setColors(product.colors.map((v) => ({ value: v.value, hexCode: v.hexCode ?? '', priceAdjustment: v.priceAdjustment ? String(v.priceAdjustment) : '' })));
    setAttributes(product.attributes.map((a) => ({ name: a.name, value: a.value })));
  }, [existing.data, hydratedFor, isEdit]);

  if (isEdit && productId == null) {
    return <ErrorState title="Invalid product" message="This product link is not valid." />;
  }
  if (isEdit && existing.isLoading) return <LoadingState label="Loading product…" />;
  if (isEdit && existing.isError) {
    return (
      <Box>
        <ErrorState title="Product not found" message={getErrorMessage(existing.error)} onRetry={() => void existing.refetch()} />
        <Button component={RouterLink} to="/admin/products" startIcon={<ArrowBackIcon />}>Back to products</Button>
      </Box>
    );
  }

  // ---- image helpers --------------------------------------------------------
  const colorNames = Array.from(new Set(colors.map((c) => c.value.trim()).filter(Boolean)));

  const addImage = () => {
    const url = newImageUrl.trim();
    if (!url) return;
    if (images.length >= 10) {
      setError('A product can have at most 10 images.');
      return;
    }
    setImages((prev) => [
      ...prev,
      { url, altText: name.trim(), color: colorNames.includes(newImageColor) ? newImageColor : '', primary: prev.length === 0 },
    ]);
    setNewImageUrl('');
    setNewImageColor('');
    setError(null);
  };

  const removeImage = (url: string) => {
    setImages((prev) => {
      const next = prev.filter((img) => img.url !== url);
      if (next.length > 0 && !next.some((img) => img.primary)) next[0] = { ...next[0], primary: true };
      return next;
    });
  };

  const makePrimary = (url: string) => {
    setImages((prev) => prev.map((img) => ({ ...img, primary: img.url === url })));
  };

  const setImageAlt = (url: string, altText: string) => {
    setImages((prev) => prev.map((img) => (img.url === url ? { ...img, altText } : img)));
  };

  const setImageColor = (url: string, color: string) => {
    setImages((prev) => prev.map((img) => (img.url === url ? { ...img, color } : img)));
  };

  // ---- variant helpers ------------------------------------------------------
  const addSize = () => setSizes((prev) => (prev.length >= 15 ? prev : [...prev, { value: '', priceAdjustment: '' }]));
  const addColor = () => setColors((prev) => (prev.length >= 15 ? prev : [...prev, { value: '', hexCode: '#4f46e5', priceAdjustment: '' }]));

  const renameColor = (index: number, value: string) => {
    const previous = colors[index]?.value ?? '';
    setColors((prev) => prev.map((c, i) => (i === index ? { ...c, value } : c)));
    if (previous.trim() && previous !== value) {
      setImages((prev) => prev.map((img) => (img.color === previous ? { ...img, color: value } : img)));
      if (newImageColor === previous) setNewImageColor(value);
    }
  };

  const removeColor = (index: number) => {
    const removed = colors[index]?.value ?? '';
    setColors((prev) => prev.filter((_, i) => i !== index));
    if (removed.trim()) {
      setImages((prev) => prev.map((img) => (img.color === removed ? { ...img, color: '' } : img)));
      if (newImageColor === removed) setNewImageColor('');
    }
  };
  const addAttribute = () => setAttributes((prev) => (prev.length >= 30 ? prev : [...prev, { name: '', value: '' }]));

  const validate = (): string | null => {
    if (name.trim().length < 2) return 'Product name is required (min. 2 characters).';
    if (!categoryId) return 'Please choose a category.';
    const priceNum = Number(price);
    if (!Number.isFinite(priceNum) || priceNum <= 0) return 'Price must be a number greater than zero.';
    if (discountPrice.trim() !== '') {
      const discountNum = Number(discountPrice);
      if (!Number.isFinite(discountNum) || discountNum < 0) return 'Discount price must be a valid non-negative amount.';
      if (discountNum >= priceNum) return 'Discount price must be less than the regular price.';
    }
    const taxNum = Number(taxPercentage);
    if (!Number.isFinite(taxNum) || taxNum < 0 || taxNum > 100) return 'Tax percentage must be between 0 and 100.';
    const threshold = Number(lowStockThreshold);
    if (!Number.isInteger(threshold) || threshold < 0) return 'Low stock threshold must be a whole number (0 or more).';
    if (!isEdit) {
      const stock = Number(initialStock);
      if (!Number.isInteger(stock) || stock < 0) return 'Initial stock must be a whole number (0 or more).';
    }
    if (images.some((img) => !img.url.trim())) return 'Every image needs a URL.';
    if (sizes.some((s) => !s.value.trim())) return 'Size options need a value (e.g. M, L, XL).';
    if (colors.some((c) => !c.value.trim())) return 'Colour options need a name (e.g. Navy).';
    if (attributes.some((a) => !a.name.trim() || !a.value.trim())) return 'Attribute rows need both a name and a value.';
    return null;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setError(null);
    setSaving(true);

    const variants: { type: VariantType; value: string; hexCode?: string; priceAdjustment?: number }[] = [
      ...sizes.map((s) => ({
        type: 'SIZE' as VariantType,
        value: s.value.trim(),
        priceAdjustment: s.priceAdjustment.trim() === '' ? undefined : Number(s.priceAdjustment),
      })),
      ...colors.map((c) => ({
        type: 'COLOR' as VariantType,
        value: c.value.trim(),
        hexCode: c.hexCode.trim() || undefined,
        priceAdjustment: c.priceAdjustment.trim() === '' ? undefined : Number(c.priceAdjustment),
      })),
    ];

    const cleanedImages = images.map((img, index) => ({
      url: img.url.trim(),
      altText: img.altText.trim() || undefined,
      color: img.color.trim() || undefined,
      primary: img.primary || index === 0,
    }));
    // Exactly one primary image.
    const primaryIndex = Math.max(0, cleanedImages.findIndex((img) => img.primary));
    cleanedImages.forEach((img, index) => { img.primary = index === primaryIndex; });

    const payload: ProductRequest = {
      name: name.trim(),
      sku: sku.trim() || undefined,
      shortDescription: shortDescription.trim() || undefined,
      description: description.trim() || undefined,
      categoryId: Number(categoryId),
      brandId: brandId ? Number(brandId) : null,
      price: Number(price),
      discountPrice: discountPrice.trim() === '' ? null : Number(discountPrice),
      taxPercentage: Number(taxPercentage),
      status,
      featured,
      lowStockThreshold: Number(lowStockThreshold),
      images: cleanedImages,
      variants,
      attributes: attributes.map((a) => ({ name: a.name.trim(), value: a.value.trim() })),
      ...(isEdit ? {} : { initialStock: Number(initialStock) }),
    };

    try {
      if (isEdit && productId != null) {
        await adminApi.updateProduct(productId, payload);
        notify(`${payload.name} updated`, 'success');
      } else {
        await adminApi.createProduct(payload);
        notify(`${payload.name} created`, 'success');
      }
      await queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'inventory'] });
      void queryClient.invalidateQueries({ queryKey: ['products'] });
      navigate('/admin/products');
    } catch (err) {
      setError(getErrorMessage(err, 'We could not save this product. Please review the fields and try again.'));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSaving(false);
    }
  };

  const priceNum = Number(price);
  const discountNum = discountPrice.trim() === '' ? null : Number(discountPrice);
  const previewSelling = discountNum != null && discountNum > 0 && discountNum < priceNum ? discountNum : priceNum;
  const previewDiscountPct = priceNum > 0 && previewSelling < priceNum ? Math.round(((priceNum - previewSelling) / priceNum) * 100) : 0;

  return (
    <>
      <Button component={RouterLink} to="/admin/products" startIcon={<ArrowBackIcon />} size="small" color="inherit" sx={{ mb: 1.5 }}>
        Back to products
      </Button>

      <AdminPageHeader
        title={isEdit ? `Edit product` : 'Add a new product'}
        subtitle={isEdit ? existing.data?.name : 'Fill in the details to add a product to your catalogue.'}
      />

      {error && (
        <Alert severity="error" sx={{ mb: 2.5 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <Box component="form" onSubmit={handleSubmit} noValidate>
        <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 330px' }, alignItems: 'start' }}>
          <Stack spacing={2.5}>
            {/* Basics */}
            <Paper sx={{ p: 2.5 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 2 }}>Basic information</Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 8 }}>
                  <TextField label="Product name" fullWidth required value={name} onChange={(e) => setName(e.target.value)} slotProps={{ htmlInput: { maxLength: 200 } }} />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField label="SKU (optional)" fullWidth value={sku} onChange={(e) => setSku(e.target.value.toUpperCase())} helperText={isEdit ? 'Unique stock keeping unit' : 'Auto-generated when left blank'} slotProps={{ htmlInput: { maxLength: 64 } }} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormControl fullWidth required>
                    <InputLabel id="pf-category">Category</InputLabel>
                    <Select labelId="pf-category" label="Category" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                      <MenuItem value="">Select category…</MenuItem>
                      {(categories.data ?? []).map((c) => <MenuItem key={c.id} value={String(c.id)}>{c.name}</MenuItem>)}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormControl fullWidth>
                    <InputLabel id="pf-brand">Brand</InputLabel>
                    <Select labelId="pf-brand" label="Brand" value={brandId} onChange={(e) => setBrandId(e.target.value)}>
                      <MenuItem value="">No brand</MenuItem>
                      {(brands.data ?? []).map((b) => <MenuItem key={b.id} value={String(b.id)}>{b.name}</MenuItem>)}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <TextField label="Short description" fullWidth value={shortDescription} onChange={(e) => setShortDescription(e.target.value)} helperText="One-line summary shown on cards and listings (max 500 chars)" slotProps={{ htmlInput: { maxLength: 500 } }} />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <TextField label="Full description" fullWidth multiline minRows={5} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe materials, features, care instructions, dimensions…" />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <FormControlLabel
                    control={<Switch checked={featured} onChange={(e) => setFeatured(e.target.checked)} />}
                    label={<Typography variant="body2">Feature this product on the home page</Typography>}
                  />
                </Grid>
              </Grid>
            </Paper>

            {/* Pricing */}
            <Paper sx={{ p: 2.5 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 2 }}>Pricing &amp; tax</Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 3 }}>
                  <TextField label="MRP (₹)" fullWidth required type="number" value={price} onChange={(e) => setPrice(e.target.value)} slotProps={{ htmlInput: { min: 0, step: '0.01' } }} />
                </Grid>
                <Grid size={{ xs: 12, sm: 3 }}>
                  <TextField label="Selling price (₹)" fullWidth type="number" value={discountPrice} onChange={(e) => setDiscountPrice(e.target.value)} helperText="Leave blank for no discount" slotProps={{ htmlInput: { min: 0, step: '0.01' } }} />
                </Grid>
                <Grid size={{ xs: 12, sm: 3 }}>
                  <TextField label="GST %" fullWidth required type="number" value={taxPercentage} onChange={(e) => setTaxPercentage(e.target.value)} slotProps={{ htmlInput: { min: 0, max: 100, step: '0.01' } }} />
                </Grid>
                <Grid size={{ xs: 12, sm: 3 }}>
                  <FormControl fullWidth>
                    <InputLabel id="pf-status">Status</InputLabel>
                    <Select labelId="pf-status" label="Status" value={status} onChange={(e) => setStatus(e.target.value as ProductStatus)}>
                      <MenuItem value="ACTIVE">Active (visible in store)</MenuItem>
                      <MenuItem value="DRAFT">Draft (hidden)</MenuItem>
                      <MenuItem value="ARCHIVED">Archived</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
              </Grid>
              {priceNum > 0 && (
                <Paper variant="outlined" sx={{ mt: 2, p: 1.75, borderRadius: 2, bgcolor: 'subtle', display: 'flex', gap: 1.5, alignItems: 'center', flexWrap: 'wrap' }}>
                  <Typography variant="body2" color="text.secondary">Storefront preview:</Typography>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>{formatPrice(previewSelling)}</Typography>
                  {previewDiscountPct > 0 && (
                    <>
                      <Typography variant="body2" color="text.secondary" sx={{ textDecoration: 'line-through' }}>{formatPrice(priceNum)}</Typography>
                      <Chip size="small" color="success" label={`${previewDiscountPct}% OFF`} sx={{ fontWeight: 700 }} />
                    </>
                  )}
                  <Typography variant="caption" color="text.secondary">+ {Number(taxPercentage) || 0}% GST at checkout</Typography>
                </Paper>
              )}
            </Paper>

            {/* Images */}
            <Paper sx={{ p: 2.5 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 0.5 }}>Images</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Add up to 10 images. Assign each image to a colour so customers see the right gallery when they pick that colour —
                &ldquo;All colours&rdquo; images are shared. The starred image is the primary image shown in listings.
              </Typography>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25} alignItems={{ sm: 'flex-start' }} sx={{ mb: 2.5 }}>
                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                  <ImageUrlField label="New image" value={newImageUrl} onChange={setNewImageUrl} helperText="Upload a file or paste an image URL, then click Add image" previewAspect="2 / 1" />
                </Box>
                {colorNames.length > 0 && (
                  <FormControl size="small" sx={{ minWidth: { xs: '100%', sm: 170 }, flexShrink: 0 }}>
                    <InputLabel id="pf-new-image-color">Image colour</InputLabel>
                    <Select
                      labelId="pf-new-image-color"
                      label="Image colour"
                      value={colorNames.includes(newImageColor) ? newImageColor : ''}
                      onChange={(e) => setNewImageColor(e.target.value)}
                    >
                      <MenuItem value="">All colours</MenuItem>
                      {colorNames.map((colorName) => (
                        <MenuItem key={colorName} value={colorName}>{colorName}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                )}
                <Button variant="contained" startIcon={<AddIcon />} onClick={addImage} disabled={!newImageUrl.trim() || images.length >= 10} sx={{ mt: { sm: 0.25 }, flexShrink: 0, whiteSpace: 'nowrap' }}>
                  Add image
                </Button>
              </Stack>
              {images.length === 0 ? (
                <Alert severity="info">No images yet. Products without images show a placeholder in the storefront.</Alert>
              ) : (
                <Stack spacing={1.5}>
                  {images.map((img, index) => {
                    const assignedColor = colorNames.includes(img.color) ? img.color : '';
                    return (
                      <Paper key={img.url} variant="outlined" sx={{ p: 1.5, borderRadius: 2.5 }}>
                        <Box
                          sx={{
                            display: 'grid',
                            gap: 1.25,
                            gridTemplateColumns: { xs: '64px minmax(0, 1fr)', sm: '64px minmax(0, 1fr) auto' },
                            alignItems: 'start',
                          }}
                        >
                          <Box
                            component="img"
                            src={resolveImageUrl(img.url)}
                            alt={img.altText || `Image ${index + 1}`}
                            sx={{ width: 64, height: 64, borderRadius: 2, objectFit: 'cover', bgcolor: 'mutedSurface' }}
                          />
                          <Box sx={{ minWidth: 0 }}>
                            <Typography variant="body2" noWrap title={img.url} sx={{ fontWeight: 600 }}>{img.url}</Typography>
                            <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'minmax(0, 1fr) 150px' }, alignItems: 'center', mt: 0.75 }}>
                              <TextField
                                size="small"
                                placeholder="Alt text (for accessibility)"
                                value={img.altText}
                                onChange={(e) => setImageAlt(img.url, e.target.value)}
                                fullWidth
                                slotProps={{ htmlInput: { 'aria-label': `Alt text for image ${index + 1}`, maxLength: 200 } }}
                              />
                              {colorNames.length > 0 ? (
                                <FormControl size="small" fullWidth>
                                  <InputLabel id={`pf-image-color-${index}`}>Shown for</InputLabel>
                                  <Select
                                    labelId={`pf-image-color-${index}`}
                                    label="Shown for"
                                    value={assignedColor}
                                    onChange={(e) => setImageColor(img.url, e.target.value)}
                                    inputProps={{ 'aria-label': `Colour for image ${index + 1}` }}
                                  >
                                    <MenuItem value="">All colours</MenuItem>
                                    {colorNames.map((colorName) => (
                                      <MenuItem key={colorName} value={colorName}>{colorName}</MenuItem>
                                    ))}
                                  </Select>
                                </FormControl>
                              ) : null}
                            </Box>
                          </Box>
                          <Stack
                            direction="row"
                            spacing={0.5}
                            sx={{
                              gridColumn: { xs: '1 / -1', sm: 'auto' },
                              justifyContent: { xs: 'flex-end', sm: 'center' },
                              alignItems: 'center',
                              flexDirection: { xs: 'row', sm: 'column' },
                            }}
                          >
                            <IconButton
                              size="small"
                              onClick={() => makePrimary(img.url)}
                              aria-label={img.primary ? 'Primary image' : 'Make primary image'}
                              color={img.primary ? 'warning' : 'default'}
                              disabled={img.primary}
                            >
                              {img.primary ? <StarIcon fontSize="small" /> : <StarBorderIcon fontSize="small" />}
                            </IconButton>
                            <IconButton size="small" color="error" onClick={() => removeImage(img.url)} aria-label={`Remove image ${index + 1}`}>
                              <DeleteOutlineIcon fontSize="small" />
                            </IconButton>
                          </Stack>
                        </Box>
                      </Paper>
                    );
                  })}
                </Stack>
              )}
            </Paper>

            {/* Variants */}
            <Paper sx={{ p: 2.5 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 0.5 }}>Options (sizes &amp; colours)</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Optional. When options exist, customers choose one of each before adding the product to their cart.
              </Typography>

              <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'minmax(0, 1fr) minmax(0, 1fr)' } }}>
                <Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Sizes</Typography>
                    <Button size="small" startIcon={<AddIcon />} onClick={addSize}>Add size</Button>
                  </Box>
                  {sizes.length === 0 && <Typography variant="caption" color="text.secondary">No sizes (e.g. clothing, footwear).</Typography>}
                  <Stack spacing={1}>
                    {sizes.map((size, index) => (
                      <Stack key={index} direction="row" spacing={1} alignItems="center">
                        <TextField size="small" label="Size" value={size.value} onChange={(e) => setSizes((prev) => prev.map((s, i) => (i === index ? { ...s, value: e.target.value } : s)))} placeholder="S, M, L, XL…" slotProps={{ htmlInput: { 'aria-label': `Size option ${index + 1}` } }} />
                        <TextField size="small" label="Price +/− ₹" type="number" value={size.priceAdjustment} onChange={(e) => setSizes((prev) => prev.map((s, i) => (i === index ? { ...s, priceAdjustment: e.target.value } : s)))} placeholder="0" sx={{ width: 120 }} slotProps={{ htmlInput: { 'aria-label': `Size price adjustment ${index + 1}` } }} />
                        <IconButton size="small" aria-label={`Remove size ${index + 1}`} onClick={() => setSizes((prev) => prev.filter((_, i) => i !== index))}>
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      </Stack>
                    ))}
                  </Stack>
                </Box>

                <Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Colours</Typography>
                    <Button size="small" startIcon={<AddIcon />} onClick={addColor}>Add colour</Button>
                  </Box>
                  {colors.length === 0 && <Typography variant="caption" color="text.secondary">No colour options.</Typography>}
                  <Stack spacing={1}>
                    {colors.map((color, index) => (
                      <Stack key={index} direction="row" spacing={1} alignItems="center">
                        <Box
                          component="input"
                          type="color"
                          aria-label={`Colour swatch ${index + 1}`}
                          value={/^#[0-9a-fA-F]{6}$/.test(color.hexCode) ? color.hexCode : '#4f46e5'}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setColors((prev) => prev.map((c, i) => (i === index ? { ...c, hexCode: e.target.value } : c)))}
                          sx={{ width: 38, height: 38, p: 0, border: '1px solid', borderColor: 'divider', borderRadius: 1.5, bgcolor: 'transparent', cursor: 'pointer', flexShrink: 0 }}
                        />
                        <TextField size="small" label="Colour name" value={color.value} onChange={(e) => renameColor(index, e.target.value)} placeholder="Navy, Olive…" slotProps={{ htmlInput: { 'aria-label': `Colour option ${index + 1}` } }} sx={{ minWidth: 0 }} />
                        <TextField size="small" label="Price +/− ₹" type="number" value={color.priceAdjustment} onChange={(e) => setColors((prev) => prev.map((c, i) => (i === index ? { ...c, priceAdjustment: e.target.value } : c)))} placeholder="0" sx={{ width: 104, flexShrink: 0 }} slotProps={{ htmlInput: { 'aria-label': `Colour price adjustment ${index + 1}` } }} />
                        <IconButton size="small" aria-label={`Remove colour ${index + 1}`} onClick={() => removeColor(index)}>
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      </Stack>
                    ))}
                  </Stack>
                </Box>
              </Box>
            </Paper>

            {/* Attributes */}
            <Paper sx={{ p: 2.5 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Specifications</Typography>
                  <Typography variant="body2" color="text.secondary">Shown as a spec table on the product page (e.g. Material: Cotton).</Typography>
                </Box>
                <Button size="small" startIcon={<AddIcon />} onClick={addAttribute}>Add row</Button>
              </Box>
              {attributes.length === 0 ? (
                <Typography variant="caption" color="text.secondary">No specifications added.</Typography>
              ) : (
                <Stack spacing={1} sx={{ mt: 1.5 }}>
                  {attributes.map((attr, index) => (
                    <Stack key={index} direction="row" spacing={1} alignItems="center">
                      <TextField size="small" label="Name" value={attr.name} onChange={(e) => setAttributes((prev) => prev.map((a, i) => (i === index ? { ...a, name: e.target.value } : a)))} placeholder="Material" slotProps={{ htmlInput: { 'aria-label': `Attribute name ${index + 1}` } }} />
                      <TextField size="small" label="Value" value={attr.value} onChange={(e) => setAttributes((prev) => prev.map((a, i) => (i === index ? { ...a, value: e.target.value } : a)))} placeholder="100% cotton" sx={{ flexGrow: 1 }} slotProps={{ htmlInput: { 'aria-label': `Attribute value ${index + 1}` } }} />
                      <IconButton size="small" aria-label={`Remove attribute ${index + 1}`} onClick={() => setAttributes((prev) => prev.filter((_, i) => i !== index))}>
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    </Stack>
                  ))}
                </Stack>
              )}
            </Paper>
          </Stack>

          {/* Sidebar */}
          <Stack spacing={2.5} sx={{ position: { lg: 'sticky' }, top: { lg: 84 } }}>
            <Paper sx={{ p: 2.5 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 2 }}>Inventory</Typography>
              <Stack spacing={2}>
                {!isEdit ? (
                  <TextField label="Initial stock" type="number" fullWidth value={initialStock} onChange={(e) => setInitialStock(e.target.value)} helperText="Units available to sell right away" slotProps={{ htmlInput: { min: 0, step: 1 } }} />
                ) : (
                  <Alert severity="info" sx={{ py: 0.5 }}>
                    Stock is currently <strong>{existing.data?.availableStock}</strong> available. Adjust stock from the Inventory page.
                  </Alert>
                )}
                <TextField label="Low stock threshold" type="number" fullWidth value={lowStockThreshold} onChange={(e) => setLowStockThreshold(e.target.value)} helperText="Alert when stock falls to or below this number" slotProps={{ htmlInput: { min: 0, step: 1 } }} />
              </Stack>
            </Paper>

            <Paper sx={{ p: 2.5 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 1.5 }}>Publish</Typography>
              <Stack spacing={1.5}>
                <Button type="submit" variant="contained" size="large" fullWidth disabled={saving}>
                  {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create product'}
                </Button>
                <Button component={RouterLink} to="/admin/products" variant="outlined" fullWidth disabled={saving}>
                  Cancel
                </Button>
              </Stack>
              <Divider sx={{ my: 2 }} />
              <Typography variant="caption" color="text.secondary">
                {isEdit
                  ? 'Changes are visible in the storefront immediately for active products.'
                  : 'New products are added to the catalogue and inventory with your initial stock.'}
              </Typography>
            </Paper>
          </Stack>
        </Box>
      </Box>
    </>
  );
}
