import React, { useState } from 'react';
import {
  Box, Typography, Button, Card, CardContent, TextField, Table,
  TableBody, TableCell, TableContainer, TableHead, TableRow, Paper,
  IconButton, Dialog, DialogTitle, DialogContent, DialogActions,
  CircularProgress, Alert, Chip, Tooltip,
} from '@mui/material';
import { Add, Edit, Delete, Save, Close } from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { variantApi, type Variant } from '../../../services/productApi';

/**
 * The variant library is defined once and reused by every product, so
 * "6 pcs" is a single row rather than one label per product. That is what
 * keeps labels from drifting apart as the menu grows.
 */
const VariantsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [error, setError] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPcs, setNewPcs] = useState('');
  const [editId, setEditId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  const [editPcs, setEditPcs] = useState('');
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const { data: variants, isLoading, error: loadError } = useQuery({
    queryKey: ['variants'],
    queryFn: () => variantApi.list().then((r) => r.data),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['variants'] });
  const errMsg = (e: any) => e?.response?.data?.error ?? 'Terjadi kesalahan.';

  const create = useMutation({
    mutationFn: () => variantApi.create({
      name: newName,
      pcs: newPcs === '' ? null : Number(newPcs),
      sort_order: (variants?.length ?? 0) + 1,
    }),
    onSuccess: () => { invalidate(); setNewName(''); setNewPcs(''); setShowAdd(false); },
    onError: (e) => setError(errMsg(e)),
  });

  const update = useMutation({
    // Pass sort_order through so a rename keeps the library's ordering.
    mutationFn: () => {
      const v = variants?.find((x) => x.id === editId);
      return variantApi.update(editId!, {
        name: editName,
        pcs: editPcs === '' ? null : Number(editPcs),
        sort_order: v?.sort_order,
      });
    },
    onSuccess: () => { invalidate(); setEditId(null); },
    onError: (e) => setError(errMsg(e)),
  });

  const remove = useMutation({
    mutationFn: (id: number) => variantApi.delete(id),
    onSuccess: () => { invalidate(); setDeleteId(null); },
    onError: (e) => setError(errMsg(e)),
  });

  const startEdit = (v: Variant) => {
    setEditId(v.id); setEditName(v.name); setEditPcs(v.pcs == null ? '' : String(v.pcs));
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
        <Box>
          <Typography variant="h5" fontWeight={700}>Pustaka Varian</Typography>
          <Typography variant="body2" color="text.secondary">
            Ukuran yang dipakai bersama semua produk — mis. 4 pcs, 6 pcs, 12 pcs.
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<Add />} onClick={() => setShowAdd(true)} sx={{ fontWeight: 700 }}>
          Tambah Varian
        </Button>
      </Box>

      <Alert severity="info" sx={{ my: 2 }}>
        Ubah nama di sini dan nama itu berubah di <strong>semua produk</strong> sekaligus —
        itu tujuan pustaka varian.
      </Alert>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
      {loadError && <Alert severity="error" sx={{ mb: 2 }}>Gagal memuat pustaka varian.</Alert>}

      {showAdd && (
        <Card sx={{ mb: 2 }}>
          <CardContent>
            <Typography variant="h6" fontWeight={700} mb={2}>Varian Baru</Typography>
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              <TextField
                label="Nama (mis. 6 pcs)"
                size="small"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                sx={{ flex: 1, minWidth: 200 }}
              />
              <TextField
                label="Jumlah pcs (opsional)"
                size="small"
                type="number"
                value={newPcs}
                onChange={(e) => setNewPcs(e.target.value)}
                helperText="Untuk sorting & laporan"
                sx={{ width: 200 }}
              />
              <Button
                variant="contained"
                startIcon={<Save />}
                onClick={() => create.mutate()}
                disabled={create.isPending || !newName}
                sx={{ alignSelf: 'flex-start', mt: 0.5 }}
              >
                Simpan
              </Button>
              <Button variant="outlined" startIcon={<Close />} onClick={() => setShowAdd(false)} sx={{ alignSelf: 'flex-start', mt: 0.5 }}>
                Batal
              </Button>
            </Box>
          </CardContent>
        </Card>
      )}

      <TableContainer component={Paper} sx={{ borderRadius: '12px' }}>
        <Table>
          <TableHead>
            <TableRow sx={{ bgcolor: '#FFF3E0' }}>
              <TableCell sx={{ fontWeight: 700 }}>Nama Varian</TableCell>
              <TableCell sx={{ fontWeight: 700 }} align="center">Pcs</TableCell>
              <TableCell sx={{ fontWeight: 700 }} align="center">Dipakai Produk</TableCell>
              <TableCell sx={{ fontWeight: 700 }} align="right">Aksi</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={4} align="center" sx={{ py: 6 }}><CircularProgress /></TableCell>
              </TableRow>
            ) : variants?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} align="center" sx={{ py: 6, color: 'text.secondary' }}>
                  Pustaka varian masih kosong. Tambahkan varian pertama.
                </TableCell>
              </TableRow>
            ) : variants?.map((v) => (
              <TableRow key={v.id} hover sx={{ '&:nth-of-type(even)': { bgcolor: '#FFFAF5' } }}>
                <TableCell>
                  {editId === v.id ? (
                    <TextField size="small" value={editName} onChange={(e) => setEditName(e.target.value)} />
                  ) : (
                    <Typography variant="body2" fontWeight={600}>{v.name}</Typography>
                  )}
                </TableCell>
                <TableCell align="center">
                  {editId === v.id ? (
                    <TextField
                      size="small"
                      type="number"
                      value={editPcs}
                      onChange={(e) => setEditPcs(e.target.value)}
                      sx={{ width: 100 }}
                    />
                  ) : (
                    <Typography variant="body2" color="text.secondary">{v.pcs ?? '—'}</Typography>
                  )}
                </TableCell>
                <TableCell align="center">
                  <Chip
                    label={v.product_count ?? 0}
                    size="small"
                    color={(v.product_count ?? 0) > 0 ? 'primary' : 'default'}
                    variant={(v.product_count ?? 0) > 0 ? 'filled' : 'outlined'}
                  />
                </TableCell>
                <TableCell align="right">
                  {editId === v.id ? (
                    <>
                      <IconButton size="small" color="primary" onClick={() => update.mutate()} disabled={update.isPending}>
                        <Save fontSize="small" />
                      </IconButton>
                      <IconButton size="small" onClick={() => setEditId(null)}>
                        <Close fontSize="small" />
                      </IconButton>
                    </>
                  ) : (
                    <>
                      <IconButton size="small" color="primary" onClick={() => startEdit(v)}>
                        <Edit fontSize="small" />
                      </IconButton>
                      <Tooltip title={(v.product_count ?? 0) > 0 ? 'Masih dipakai produk' : 'Hapus'}>
                        <span>
                          <IconButton
                            size="small"
                            color="error"
                            disabled={(v.product_count ?? 0) > 0}
                            onClick={() => setDeleteId(v.id)}
                          >
                            <Delete fontSize="small" />
                          </IconButton>
                        </span>
                      </Tooltip>
                    </>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={deleteId !== null} onClose={() => setDeleteId(null)}>
        <DialogTitle>Hapus Varian?</DialogTitle>
        <DialogContent>
          <Typography>Varian ini akan hilang dari pustaka. Lanjutkan?</Typography>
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

export default VariantsPage;
