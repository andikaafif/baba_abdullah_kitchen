import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Button, Card, CardContent, TextField, Table,
  TableBody, TableCell, TableContainer, TableHead, TableRow, Paper,
  IconButton, Dialog, DialogTitle, DialogContent, DialogActions,
  CircularProgress, Alert, Chip, Avatar, Tooltip, InputAdornment,
} from '@mui/material';
import { Add, Edit, Delete, Search } from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { packageApi } from '../../../services/productApi';
import { formatRupiah } from '../../../utils/format';

/**
 * A package is a bundle priced on its own, built from real product variants —
 * so selling one can draw down the stock of everything inside it.
 */
const PackageListPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const { data: packages, isLoading, error } = useQuery({
    queryKey: ['packages'],
    queryFn: () => packageApi.list().then((r) => r.data),
  });

  const remove = useMutation({
    mutationFn: (id: number) => packageApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['packages'] });
      setDeleteId(null);
    },
  });

  const filtered = (packages ?? []).filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  /** What the items would cost if bought separately — shows the bundle saving. */
  const separateValue = (items: Array<{ price: number; quantity: number }>) =>
    items.reduce((sum, i) => sum + Number(i.price) * i.quantity, 0);

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
        <Box>
          <Typography variant="h5" fontWeight={700}>Paket</Typography>
          <Typography variant="body2" color="text.secondary">
            Bundel berisi beberapa varian produk dengan harga tersendiri
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => navigate('/dashboard/packages/new')}
          sx={{ fontWeight: 700 }}
        >
          Tambah Paket
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>Gagal memuat paket. Pastikan backend berjalan.</Alert>}

      <Card sx={{ mb: 2 }}>
        <CardContent sx={{ py: '12px !important' }}>
          <TextField
            placeholder="Cari paket..."
            size="small"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> }}
            sx={{ minWidth: 260 }}
          />
        </CardContent>
      </Card>

      <TableContainer component={Paper} sx={{ borderRadius: '12px' }}>
        <Table>
          <TableHead>
            <TableRow sx={{ bgcolor: '#FFF3E0' }}>
              <TableCell sx={{ fontWeight: 700 }}>Paket</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Isi Paket</TableCell>
              <TableCell sx={{ fontWeight: 700 }} align="right">Harga Paket</TableCell>
              <TableCell sx={{ fontWeight: 700 }} align="right">Nilai Terpisah</TableCell>
              <TableCell sx={{ fontWeight: 700 }} align="center">Tersedia</TableCell>
              <TableCell sx={{ fontWeight: 700 }} align="center">Status</TableCell>
              <TableCell sx={{ fontWeight: 700 }} align="right">Aksi</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 6 }}><CircularProgress /></TableCell>
              </TableRow>
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 6, color: 'text.secondary' }}>
                  Belum ada paket
                </TableCell>
              </TableRow>
            ) : filtered.map((p) => {
              const separate = separateValue(p.items ?? []);
              const saving = separate - Number(p.price);
              return (
                <TableRow key={p.id} hover sx={{ '&:nth-of-type(even)': { bgcolor: '#FFFAF5' } }}>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Avatar
                        src={p.photo_url ?? undefined}
                        alt={p.name}
                        variant="rounded"
                        sx={{ width: 48, height: 48, bgcolor: '#FFF3E0' }}
                      />
                      <Box>
                        <Typography variant="body2" fontWeight={600}>{p.name}</Typography>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ display: 'block', maxWidth: 220 }}
                          noWrap
                        >
                          {p.description}
                        </Typography>
                      </Box>
                    </Box>
                  </TableCell>
                  <TableCell>
                    {(p.items ?? []).length === 0 ? (
                      <Typography variant="caption" color="text.disabled">Kosong</Typography>
                    ) : (
                      (p.items ?? []).map((it) => (
                        <Typography key={it.id} variant="caption" sx={{ display: 'block' }}>
                          {it.product_name} · {it.variant_name} × {it.quantity}
                        </Typography>
                      ))
                    )}
                  </TableCell>
                  <TableCell align="right">
                    <Typography variant="body2" fontWeight={600}>
                      {formatRupiah(Number(p.price))}
                    </Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Typography variant="body2" color="text.secondary">
                      {formatRupiah(separate)}
                    </Typography>
                    {saving > 0 && (
                      <Typography variant="caption" color="success.main">
                        hemat {formatRupiah(saving)}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell align="center">
                    <Tooltip title="Dibatasi stok komponen terkecil">
                      <Chip
                        label={p.available ?? 0}
                        size="small"
                        color={(p.available ?? 0) > 0 ? 'success' : 'error'}
                      />
                    </Tooltip>
                  </TableCell>
                  <TableCell align="center">
                    <Chip
                      label={p.is_active ? 'Aktif' : 'Nonaktif'}
                      size="small"
                      color={p.is_active ? 'success' : 'default'}
                    />
                  </TableCell>
                  <TableCell align="right">
                    <IconButton
                      size="small"
                      color="primary"
                      onClick={() => navigate(`/dashboard/packages/${p.id}`)}
                    >
                      <Edit fontSize="small" />
                    </IconButton>
                    <IconButton size="small" color="error" onClick={() => setDeleteId(p.id)}>
                      <Delete fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={deleteId !== null} onClose={() => setDeleteId(null)}>
        <DialogTitle>Hapus Paket?</DialogTitle>
        <DialogContent>
          <Typography>Paket akan dinonaktifkan (soft delete). Lanjutkan?</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteId(null)}>Batal</Button>
          <Button
            color="error"
            variant="contained"
            disabled={remove.isPending}
            onClick={() => deleteId && remove.mutate(deleteId)}
          >
            {remove.isPending ? <CircularProgress size={20} color="inherit" /> : 'Hapus'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default PackageListPage;
