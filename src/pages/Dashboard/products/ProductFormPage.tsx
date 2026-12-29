import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, Link as RouterLink } from 'react-router-dom';
import {
  Box, Button, Card, CardContent, Typography, TextField, Grid,
  Select, MenuItem, FormControl, InputLabel, Switch, FormControlLabel,
  IconButton, Alert, CircularProgress, Divider, Paper, Chip,
  FormHelperText, Autocomplete,
} from '@mui/material';
import { Add, Delete, ArrowBack, CloudUpload } from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  productApi, categoryApi, variantApi, addonApi,
  type Variant, type Addon,
} from '../../../services/productApi';
import { formatRupiah } from '../../../utils/format';

interface VariantRow {
  /** product_variants link-row id; absent for a row being added. */
  id?: number;
  /** variants library id — this is what gets saved. */
  variant_id: number | null;
  price: number | string;
  cost_price: number | string;
  stock: number | string;
  /** Pieces one sold unit consumes (1 = per-serving, 4/6/12 = per piece). */
  stock_per_sale: number | string;
}

const emptyVariant = (): VariantRow => ({
  variant_id: null, price: '', cost_price: '', stock: '', stock_per_sale: '',
});

const ProductFormPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const isEdit = !!id;
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [subcategoryId, setSubcategoryId] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [variants, setVariants] = useState<VariantRow[]>([emptyVariant()]);
  const [addonIds, setAddonIds] = useState<number[]>([]);
  const [submitError, setSubmitError] = useState('');

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoryApi.list().then((r) => r.data),
  });

  const { data: variantLibrary } = useQuery({
    queryKey: ['variants'],
    queryFn: () => variantApi.list().then((r) => r.data),
  });

  const { data: addons } = useQuery({
    queryKey: ['addons'],
    queryFn: () => addonApi.list().then((r) => r.data),
  });

  const { data: product, isLoading: loadingProduct } = useQuery({
    queryKey: ['product', id],
    queryFn: () => productApi.get(Number(id)).then((r) => r.data),
    enabled: isEdit,
  });

  // Subcategories belong to the chosen category, so the picker is derived.
  const activeCategory = categories?.find((c) => String(c.id) === categoryId);
  const subcategories = activeCategory?.subcategories ?? [];

  useEffect(() => {
    if (product) {
      setName(product.name);
      setDescription(product.description ?? '');
      setCategoryId(String(product.category_id));
      setSubcategoryId(product.subcategory_id ? String(product.subcategory_id) : '');
      setIsActive(!!product.is_active);
      setPhotoUrl(product.photo_url ?? '');
      setVariants(
        product.variants.map((v) => ({
          id: v.id,
          variant_id: v.variant_id ?? null,
          price: v.price,
          cost_price: v.cost_price ?? 0,
          stock: v.stock ?? 0,
          stock_per_sale: v.stock_per_sale ?? 1,
        }))
      );
      setAddonIds((product.addons ?? []).map((a) => a.id));
    }
  }, [product]);

  const mutation = useMutation({
    mutationFn: (fd: FormData) =>
      isEdit ? productApi.update(Number(id), fd) : productApi.create(fd),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['products-inventory'] });
      navigate('/dashboard/products');
    },
    onError: () => setSubmitError('Gagal menyimpan produk. Coba lagi.'),
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleVariantChange = (idx: number, field: keyof VariantRow, value: unknown) => {
    setVariants((prev) => prev.map((v, i) => (i === idx ? { ...v, [field]: value } : v)));
  };

  /** Variants already used on another row — the same size cannot be sold twice. */
  const usedVariantIds = useMemo(
    () => new Set(variants.map((v) => v.variant_id).filter((v): v is number => v != null)),
    [variants]
  );

  /** Live margin preview, so pricing mistakes are obvious before saving. */
  const totalMargin = variants.reduce((sum, v) => {
    const price = Number(v.price) || 0;
    const cost = Number(v.cost_price) || 0;
    return sum + (price - cost);
  }, 0);

  const selectedAddonCost = addonIds.reduce(
    (sum, aid) => sum + Number(addons?.find((a) => a.id === aid)?.price ?? 0),
    0
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    const cleaned = variants.filter((v) => v.variant_id != null);
    if (cleaned.length === 0) {
      setSubmitError('Tambahkan minimal satu varian dari pustaka varian.');
      return;
    }

    const fd = new FormData();
    fd.append('name', name);
    fd.append('description', description);
    fd.append('category_id', categoryId);
    fd.append('subcategory_id', subcategoryId);
    fd.append('is_active', isActive ? '1' : '0');
    if (photoFile) fd.append('photo', photoFile);
    else if (photoUrl) fd.append('photo_url', photoUrl);

    // The API wants variant_id (shared-library id) plus the price, cost and
    // stock that belong to THIS product. Labels are no longer sent — the
    // label lives once in the library.
    fd.append('variants', JSON.stringify(cleaned.map((v) => ({
      variant_id: v.variant_id,
      price: Number(v.price),
      cost_price: Number(v.cost_price) || 0,
      stock: Number(v.stock) || 0,
      stock_per_sale: Math.max(1, Number(v.stock_per_sale) || 1),
    }))));

    fd.append('addon_ids', JSON.stringify(addonIds));
    mutation.mutate(fd);
  };

  if (isEdit && loadingProduct) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  const noVariantsInLibrary = !variantLibrary || variantLibrary.length === 0;

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
        <IconButton onClick={() => navigate('/dashboard/products')}><ArrowBack /></IconButton>
        <Box>
          <Typography variant="h5" fontWeight={700}>
            {isEdit ? 'Edit Produk' : 'Tambah Produk Baru'}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {isEdit ? 'Perbarui informasi produk' : 'Isi detail produk baru'}
          </Typography>
        </Box>
      </Box>

      {submitError && <Alert severity="error" sx={{ mb: 2 }}>{submitError}</Alert>}

      <form onSubmit={handleSubmit}>
        <Grid container spacing={3}>
          {/* Left: basic info */}
          <Grid size={{ xs: 12, md: 8 }}>
            <Card>
              <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                <Typography variant="h6" fontWeight={700}>Informasi Produk</Typography>
                <TextField
                  label="Nama Produk"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  fullWidth
                />
                <TextField
                  label="Deskripsi"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  multiline
                  rows={3}
                  fullWidth
                />
                {/* Kategori -> Subkategori. Subcategories are optional and
                    scoped to the chosen category, so this second level only
                    appears when the category actually has any. */}
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <FormControl fullWidth required>
                      <InputLabel>Kategori</InputLabel>
                      <Select
                        label="Kategori"
                        value={categoryId}
                        onChange={(e) => {
                          setCategoryId(e.target.value as string);
                          setSubcategoryId('');
                        }}
                      >
                        {categories?.map((c) => (
                          <MenuItem key={c.id} value={String(c.id)}>{c.name}</MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <FormControl fullWidth disabled={!categoryId || subcategories.length === 0}>
                      <InputLabel>Subkategori (opsional)</InputLabel>
                      <Select
                        label="Subkategori (opsional)"
                        value={subcategoryId}
                        onChange={(e) => setSubcategoryId(e.target.value as string)}
                      >
                        <MenuItem value=""><em>Tidak ada</em></MenuItem>
                        {subcategories.map((s) => (
                          <MenuItem key={s.id} value={String(s.id)}>{s.name}</MenuItem>
                        ))}
                      </Select>
                      <FormHelperText>
                        {categoryId && subcategories.length === 0
                          ? 'Kategori ini belum punya subkategori.'
                          : 'Produk bisa langsung di bawah kategori.'}
                      </FormHelperText>
                    </FormControl>
                  </Grid>
                </Grid>

                <FormControlLabel
                  control={<Switch checked={isActive} onChange={(e) => setIsActive(e.target.checked)} color="primary" />}
                  label="Produk Aktif"
                />
              </CardContent>
            </Card>

            {/* Variants — picked from the shared library */}
            <Card sx={{ mt: 3 }}>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Box>
                    <Typography variant="h6" fontWeight={700}>Varian Produk</Typography>
                    <Typography variant="caption" color="text.secondary">
                      Pilih dari pustaka varian. Harga &amp; stok diisi per produk.
                    </Typography>
                  </Box>
                  <Button
                    size="small"
                    startIcon={<Add />}
                    disabled={noVariantsInLibrary}
                    onClick={() => setVariants((v) => [...v, emptyVariant()])}
                  >
                    Tambah Varian
                  </Button>
                </Box>

                {noVariantsInLibrary && (
                  <Alert severity="warning" sx={{ mt: 1 }}>
                    Pustaka varian masih kosong. Buat varian dulu di{' '}
                    <RouterLink to="/dashboard/variants">Pustaka Varian</RouterLink>.
                  </Alert>
                )}

                {variants.map((v, idx) => {
                  const selected = variantLibrary?.find((lib) => lib.id === v.variant_id);
                  const margin = (Number(v.price) || 0) - (Number(v.cost_price) || 0);
                  return (
                    <Paper key={idx} variant="outlined" sx={{ p: 2, mt: 2, borderRadius: 2 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                        <Typography variant="subtitle2" fontWeight={600}>
                          Varian #{idx + 1}
                          {selected?.pcs ? ` — ${selected.pcs} pcs` : ''}
                        </Typography>
                        {variants.length > 1 && (
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                          >
                            <Delete fontSize="small" />
                          </IconButton>
                        )}
                      </Box>
                      <Grid container spacing={2}>
                        <Grid size={{ xs: 12, sm: 6 }}>
                          <Autocomplete
                            size="small"
                            options={variantLibrary ?? []}
                            getOptionLabel={(o: Variant) => o.name}
                            value={selected ?? null}
                            isOptionEqualToValue={(a, b) => a.id === b.id}
                            getOptionDisabled={(o) => usedVariantIds.has(o.id) && o.id !== v.variant_id}
                            onChange={(_e, val) => handleVariantChange(idx, 'variant_id', val?.id ?? null)}
                            renderInput={(params) => (
                              <TextField {...params} label="Varian (dari pustaka)" required />
                            )}
                          />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                          <TextField
                            label="Stok (pcs)"
                            type="number"
                            value={v.stock}
                            onChange={(e) => handleVariantChange(idx, 'stock', e.target.value)}
                            fullWidth
                            size="small"
                            inputProps={{ min: 0 }}
                          />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                          <TextField
                            label="Pcs per Penjualan"
                            type="number"
                            value={v.stock_per_sale}
                            onChange={(e) => handleVariantChange(idx, 'stock_per_sale', e.target.value)}
                            fullWidth
                            size="small"
                            inputProps={{ min: 1 }}
                            placeholder="1"
                            helperText="Berapa pcs stok berkurang tiap 1 unit terjual. Dimsum 4 pcs = 4; nasi/minuman = 1."
                          />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                          <TextField
                            label="Harga Jual (Rp)"
                            type="number"
                            value={v.price}
                            onChange={(e) => handleVariantChange(idx, 'price', e.target.value)}
                            fullWidth
                            required
                            size="small"
                            inputProps={{ min: 0 }}
                          />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                          <TextField
                            label="HPP / Modal (Rp)"
                            type="number"
                            value={v.cost_price}
                            onChange={(e) => handleVariantChange(idx, 'cost_price', e.target.value)}
                            fullWidth
                            size="small"
                            inputProps={{ min: 0 }}
                            helperText={
                              v.price !== '' && v.cost_price !== ''
                                ? `Margin ${formatRupiah(margin)}`
                                : ' '
                            }
                          />
                        </Grid>
                      </Grid>
                    </Paper>
                  );
                })}

                {variants.length > 0 && variants[0].price !== '' && (
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2 }}>
                    Total margin dari {variants.length} varian: {formatRupiah(totalMargin)}
                  </Typography>
                )}
              </CardContent>
            </Card>

            {/* Add-ons — a product only offers what is ticked here */}
            <Card sx={{ mt: 3 }}>
              <CardContent>
                <Typography variant="h6" fontWeight={700}>Add-on yang Boleh Ditawarkan</Typography>
                <Typography variant="caption" color="text.secondary">
                  Pelanggan hanya melihat add-on yang dipilih di sini.
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 2 }}>
                  {(addons ?? []).map((a: Addon) => {
                    const on = addonIds.includes(a.id);
                    return (
                      <Chip
                        key={a.id}
                        label={`${a.name} · ${formatRupiah(Number(a.price))}`}
                        onClick={() =>
                          setAddonIds((prev) =>
                            prev.includes(a.id) ? prev.filter((x) => x !== a.id) : [...prev, a.id]
                          )
                        }
                        color={on ? 'primary' : 'default'}
                        variant={on ? 'filled' : 'outlined'}
                        sx={{ fontWeight: 600 }}
                      />
                    );
                  })}
                  {(!addons || addons.length === 0) && (
                    <Typography variant="body2" color="text.secondary">
                      Belum ada add-on. Buat dulu di{' '}
                      <RouterLink to="/dashboard/addons">Add-on</RouterLink>.
                    </Typography>
                  )}
                </Box>
                {addonIds.length > 0 && (
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2 }}>
                    {addonIds.length} add-on dipilih · tambahan harga s/d {formatRupiah(selectedAddonCost)}
                  </Typography>
                )}
              </CardContent>
            </Card>
          </Grid>

          {/* Right: photo + actions */}
          <Grid size={{ xs: 12, md: 4 }}>
            <Card>
              <CardContent>
                <Typography variant="h6" fontWeight={700} mb={2}>Foto Produk</Typography>
                <Box
                  sx={{
                    border: '2px dashed',
                    borderColor: 'primary.main',
                    borderRadius: 3,
                    p: 2,
                    textAlign: 'center',
                    bgcolor: '#FFF8F0',
                    mb: 2,
                  }}
                >
                  {(photoPreview || photoUrl) ? (
                    <Box
                      component="img"
                      src={photoPreview ?? photoUrl}
                      alt="Preview"
                      sx={{ width: '100%', height: 180, objectFit: 'cover', borderRadius: 2 }}
                    />
                  ) : (
                    <Box sx={{ py: 4 }}>
                      <CloudUpload sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
                      <Typography variant="body2" color="text.secondary">Upload foto produk</Typography>
                    </Box>
                  )}
                </Box>
                <Button variant="outlined" component="label" fullWidth startIcon={<CloudUpload />}>
                  Pilih Foto
                  <input type="file" hidden accept="image/*" onChange={handleFileChange} />
                </Button>
                <Divider sx={{ my: 2 }} />
                <TextField
                  label="Atau masukkan URL foto"
                  value={photoUrl}
                  onChange={(e) => { setPhotoUrl(e.target.value); setPhotoPreview(null); setPhotoFile(null); }}
                  fullWidth
                  size="small"
                  placeholder="https://..."
                />
              </CardContent>
            </Card>

            <Box sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              <Button
                type="submit"
                variant="contained"
                size="large"
                fullWidth
                disabled={mutation.isPending}
                sx={{ fontWeight: 700 }}
              >
                {mutation.isPending
                  ? <CircularProgress size={24} color="inherit" />
                  : isEdit ? 'Simpan Perubahan' : 'Tambah Produk'}
              </Button>
              <Button variant="outlined" fullWidth onClick={() => navigate('/dashboard/products')}>
                Batal
              </Button>
            </Box>
          </Grid>
        </Grid>
      </form>
    </Box>
  );
};

export default ProductFormPage;
