import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Box, Button, Card, CardContent, Typography, TextField, Grid,
  IconButton, Alert, CircularProgress, Divider, Paper, Autocomplete,
  Switch, FormControlLabel, Chip, Table, TableBody, TableCell,
  TableHead, TableRow,
} from '@mui/material';
import { Add, Delete, ArrowBack, CloudUpload } from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { packageApi, productApi, type ProductVariant } from '../../../services/productApi';
import { formatRupiah, variantUnitsLeft } from '../../../utils/format';

/** One chosen component of the bundle: a real product variant + quantity. */
interface ItemRow {
  product_variant_id: number | null;
  quantity: number | string;
}

const emptyItem = (): ItemRow => ({ product_variant_id: null, quantity: 1 });

/** A flattened, selectable product variant, labelled for the picker. */
interface VariantOption {
  /** product_variants link-row id. */
  id: number;
  label: string;
  price: number;
  /** Stock on hand, counted in pieces. */
  stock: number;
  /** Pieces one sold unit consumes (1 = per-serving item). */
  stockPerSale: number;
  product_name: string;
  variant_name: string;
}

const PackageFormPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const isEdit = !!id;
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState<number | string>('');
  const [costPrice, setCostPrice] = useState<number | string>('');
  const [isActive, setIsActive] = useState(true);
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [items, setItems] = useState<ItemRow[]>([emptyItem()]);
  const [submitError, setSubmitError] = useState('');

  // Every sellable variant across all products, for the component picker.
  const { data: products } = useQuery({
    queryKey: ['products', 'all-for-packages'],
    queryFn: () => productApi.list().then((r) => r.data),
  });

  const options: VariantOption[] = useMemo(
    () =>
      (products ?? []).flatMap((p) =>
        (p.variants ?? []).map((v: ProductVariant) => ({
          id: v.id!,
          label: `${p.name} — ${v.label}`,
          price: Number(v.price),
          stock: v.stock ?? 0,
          stockPerSale: Math.max(1, Number(v.stock_per_sale) || 1),
          product_name: p.name,
          variant_name: v.label,
        }))
      ),
    [products]
  );

  const { data: pkg, isLoading } = useQuery({
    queryKey: ['package', id],
    queryFn: () => packageApi.get(Number(id)).then((r) => r.data),
    enabled: isEdit,
  });

  useEffect(() => {
    if (pkg) {
      setName(pkg.name);
      setDescription(pkg.description ?? '');
      setPrice(pkg.price);
      setCostPrice(pkg.cost_price);
      setIsActive(!!pkg.is_active);
      setPhotoUrl(pkg.photo_url ?? '');
      setItems(
        (pkg.items ?? []).map((it) => ({
          product_variant_id: it.product_variant_id,
          quantity: it.quantity,
        }))
      );
    }
  }, [pkg]);

  const mutation = useMutation({
    mutationFn: (fd: FormData) =>
      isEdit ? packageApi.update(Number(id), fd) : packageApi.create(fd),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['packages'] });
      navigate('/dashboard/packages');
    },
    onError: () => setSubmitError('Gagal menyimpan paket. Coba lagi.'),
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const usedIds = useMemo(
    () => new Set(items.map((i) => i.product_variant_id).filter((v): v is number => v != null)),
    [items]
  );

  const chosen = items
    .map((i) => ({ item: i, opt: options.find((o) => o.id === i.product_variant_id) }))
    .filter((x): x is { item: ItemRow; opt: VariantOption } => !!x.opt);

  /** What the components cost if bought separately — the bundle's reference value. */
  const separateValue = chosen.reduce(
    (sum, { item, opt }) => sum + opt.price * (Number(item.quantity) || 0),
    0
  );

  /** Bundle stock is limited by whichever component runs out first.
   *  Each line consumes quantity * stockPerSale pieces of stock. */
  const buildable = chosen.length
    ? Math.min(...chosen.map(({ item, opt }) =>
        Math.floor(opt.stock / (Math.max(1, Number(item.quantity) || 1) * opt.stockPerSale))
      ))
    : 0;

  const saving = separateValue - (Number(price) || 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    const cleaned = items.filter((i) => i.product_variant_id != null);
    if (cleaned.length === 0) {
      setSubmitError('Tambahkan minimal satu item ke dalam paket.');
      return;
    }

    const fd = new FormData();
    fd.append('name', name);
    fd.append('description', description);
    fd.append('price', String(Number(price) || 0));
    fd.append('cost_price', String(Number(costPrice) || 0));
    fd.append('is_active', isActive ? '1' : '0');
    // Keep the existing position in the list when editing.
    if (isEdit && pkg?.sort_order !== undefined) fd.append('sort_order', String(pkg.sort_order));
    if (photoFile) fd.append('photo', photoFile);
    else if (photoUrl) fd.append('photo_url', photoUrl);
    // Always tell the API a photo decision was made when editing, so clearing
    // the URL actually removes the stored image instead of being ignored.
    else if (isEdit) fd.append('photo_url', '');
    fd.append('items', JSON.stringify(cleaned.map((i) => ({
      product_variant_id: i.product_variant_id,
      quantity: Number(i.quantity) || 1,
    }))));

    mutation.mutate(fd);
  };

  if (isEdit && isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
        <IconButton onClick={() => navigate('/dashboard/packages')}><ArrowBack /></IconButton>
        <Box>
          <Typography variant="h5" fontWeight={700}>
            {isEdit ? 'Edit Paket' : 'Tambah Paket Baru'}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Susun paket dari varian produk yang sudah ada
          </Typography>
        </Box>
      </Box>

      {submitError && <Alert severity="error" sx={{ mb: 2 }}>{submitError}</Alert>}

      <form onSubmit={handleSubmit}>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 8 }}>
            <Card>
              <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                <Typography variant="h6" fontWeight={700}>Informasi Paket</Typography>
                <TextField
                  label="Nama Paket"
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
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      label="Harga Paket (Rp)"
                      type="number"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      fullWidth
                      required
                      inputProps={{ min: 0 }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      label="HPP / Modal Paket (Rp)"
                      type="number"
                      value={costPrice}
                      onChange={(e) => setCostPrice(e.target.value)}
                      fullWidth
                      inputProps={{ min: 0 }}
                    />
                  </Grid>
                </Grid>
                <FormControlLabel
                  control={<Switch checked={isActive} onChange={(e) => setIsActive(e.target.checked)} color="primary" />}
                  label="Paket Aktif"
                />
              </CardContent>
            </Card>

            {/* Package contents */}
            <Card sx={{ mt: 3 }}>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Box>
                    <Typography variant="h6" fontWeight={700}>Isi Paket</Typography>
                    <Typography variant="caption" color="text.secondary">
                      Stok paket mengikuti stok komponen terkecil.
                    </Typography>
                  </Box>
                  <Button
                    size="small"
                    startIcon={<Add />}
                    onClick={() => setItems((v) => [...v, emptyItem()])}
                  >
                    Tambah Item
                  </Button>
                </Box>

                {items.map((it, idx) => {
                  const opt = options.find((o) => o.id === it.product_variant_id);
                  return (
                    <Paper key={idx} variant="outlined" sx={{ p: 2, mt: 2, borderRadius: 2 }}>
                      <Grid container spacing={2} alignItems="center">
                        <Grid size={{ xs: 12, sm: 7 }}>
                          <Autocomplete
                            size="small"
                            options={options}
                            getOptionLabel={(o: VariantOption) => o.label}
                            value={opt ?? null}
                            isOptionEqualToValue={(a, b) => a.id === b.id}
                            getOptionDisabled={(o) => usedIds.has(o.id) && o.id !== it.product_variant_id}
                            onChange={(_e, val) =>
                              setItems((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, product_variant_id: val?.id ?? null } : row
                                )
                              )
                            }
                            renderInput={(params) => (
                              <TextField {...params} label="Varian produk" required />
                            )}
                          />
                        </Grid>
                        <Grid size={{ xs: 8, sm: 3 }}>
                          <TextField
                            label="Jumlah"
                            type="number"
                            size="small"
                            value={it.quantity}
                            onChange={(e) =>
                              setItems((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, quantity: e.target.value } : row
                                )
                              )
                            }
                            fullWidth
                            inputProps={{ min: 1 }}
                          />
                        </Grid>
                        <Grid size={{ xs: 4, sm: 2 }} sx={{ textAlign: 'right' }}>
                          <IconButton
                            size="small"
                            color="error"
                            disabled={items.length === 1}
                            onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                          >
                            <Delete fontSize="small" />
                          </IconButton>
                        </Grid>
                        {opt && (
                          <Grid size={12}>
                            <Typography variant="caption" color="text.secondary">
                              {formatRupiah(opt.price)} × {it.quantity || 0} ={' '}
                              {formatRupiah(opt.price * (Number(it.quantity) || 0))}
                              {' · '}stok tersedia {opt.stock} pcs
                              {opt.stockPerSale > 1 ? ` (≈ ${variantUnitsLeft({ stock: opt.stock, stockPerSale: opt.stockPerSale })} porsi)` : ''}
                            </Typography>
                          </Grid>
                        )}
                      </Grid>
                    </Paper>
                  );
                })}

                {/* Live composition summary */}
                {chosen.length > 0 && (
                  <Box sx={{ mt: 2 }}>
                    <Divider sx={{ mb: 2 }} />
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 1 }}>
                      <Chip
                        label={`Nilai terpisah ${formatRupiah(separateValue)}`}
                        size="small"
                        variant="outlined"
                      />
                      <Chip
                        label={`Bisa dibuat ${buildable}`}
                        size="small"
                        color={buildable > 0 ? 'success' : 'error'}
                      />
                      {saving > 0 && (
                        <Chip
                          label={`Pelanggan hemat ${formatRupiah(saving)}`}
                          size="small"
                          color="success"
                        />
                      )}
                      {saving < 0 && (
                        <Chip
                          label={`Lebih mahal ${formatRupiah(-saving)} dari beli terpisah`}
                          size="small"
                          color="warning"
                        />
                      )}
                    </Box>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>

          {/* Right: photo + actions */}
          <Grid size={{ xs: 12, md: 4 }}>
            <Card>
              <CardContent>
                <Typography variant="h6" fontWeight={700} mb={2}>Foto Paket</Typography>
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
                      <Typography variant="body2" color="text.secondary">Upload foto paket</Typography>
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

            {/* Contents at a glance */}
            {chosen.length > 0 && (
              <Card sx={{ mt: 2 }}>
                <CardContent>
                  <Typography variant="subtitle2" fontWeight={700} mb={1}>Ringkasan Isi</Typography>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 700, px: 0.5 }}>Item</TableCell>
                        <TableCell sx={{ fontWeight: 700, px: 0.5 }} align="right">Qty</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {chosen.map(({ item, opt }) => (
                        <TableRow key={opt.id}>
                          <TableCell sx={{ px: 0.5 }}>
                            <Typography variant="caption">{opt.product_name}</Typography>
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                              {opt.variant_name}
                            </Typography>
                          </TableCell>
                          <TableCell sx={{ px: 0.5 }} align="right">
                            <Typography variant="caption">{item.quantity}</Typography>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}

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
                  : isEdit ? 'Simpan Perubahan' : 'Tambah Paket'}
              </Button>
              <Button variant="outlined" fullWidth onClick={() => navigate('/dashboard/packages')}>
                Batal
              </Button>
            </Box>
          </Grid>
        </Grid>
      </form>
    </Box>
  );
};

export default PackageFormPage;
