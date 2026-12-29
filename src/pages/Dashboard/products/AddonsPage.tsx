import React, { useState } from 'react';
import {
  Box, Typography, Button, Card, CardContent, TextField, Table,
  TableBody, TableCell, TableContainer, TableHead, TableRow, Paper,
  IconButton, Dialog, DialogTitle, DialogContent, DialogActions,
  CircularProgress, Alert, Chip, Switch, Tooltip,
} from '@mui/material';
import { Add, Edit, Delete, Save, Close } from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { addonApi, type Addon } from '../../../services/productApi';
import { formatRupiah } from '../../../utils/format';

/**
 * Add-ons are defined once, then ticked on for whichever products may offer
 * them — so a customer only ever sees valid combinations such as
 * "Extra Cheese" on a dim sum, never on a drink.
 */
const AddonsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [error, setError] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newCost, setNewCost] = useState('');
  const [editId, setEditId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editCost, setEditCost] = useState('');
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const { data: addons, isLoading } = useQuery({
    queryKey: ['addons'],
    queryFn: () => addonApi.list().then((r) => r.data),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['addons'] });
    queryClient.invalidateQueries({ queryKey: ['products'] });
  };
  const errMsg = (e: any) => e?.response?.data?.error ?? 'Terjadi kesalahan.';

  const create = useMutation({
    mutationFn: () => addonApi.create({
      name: newName,
      price: Number(newPrice) || 0,
      cost_price: Number(newCost) || 0,
      sort_order: (addons?.length ?? 0) + 1,
    }),
    onSuccess: () => { invalidate(); setNewName(''); setNewPrice(''); setNewCost(''); setShowAdd(false); },
    onError: (e) => setError(errMsg(e)),
  });

  const update = useMutation({
    // Carry is_active and sort_order so an edit does not re-activate a
    // disabled add-on or reset its position.
    mutationFn: () => {
      const a = addons?.find((x) => x.id === editId);
      return addonApi.update(editId!, {
        name: editName,
        price: Number(editPrice) || 0,
        cost_price: Number(editCost) || 0,
        is_active: a?.is_active,
        sort_order: a?.sort_order,
      });
    },
    onSuccess: () => { invalidate(); setEditId(null); },
    onError: (e) => setError(errMsg(e)),
  });

  const toggleActive = useMutation({
    mutationFn: (a: Addon) => addonApi.update(a.id, {
      name: a.name, price: Number(a.price), cost_price: Number(a.cost_price),
      is_active: a.is_active ? 0 : 1, sort_order: a.sort_order,
    }),
    onSuccess: invalidate,
    onError: (e) => setError(errMsg(e)),
  });

  const remove = useMutation({
    mutationFn: (id: number) => addonApi.delete(id),
    onSuccess: () => { invalidate(); setDeleteId(null); },
    onError: (e) => setError(errMsg(e)),
  });

  const startEdit = (a: Addon) => {
    setEditId(a.id); setEditName(a.name);
    setEditPrice(String(a.price ?? 0)); setEditCost(String(a.cost_price ?? 0));
  };

  const margin = (p: string, c: string) => (Number(p) || 0) - (Number(c) || 0);

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
        <Box>
          <Typography variant="h5" fontWeight={700}>Add-on</Typography>
          <Typography variant="body2" color="text.secondary">
            Tambahan opsional — mis. Extra Cheese, Extra Telur.
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<Add />} onClick={() => setShowAdd(true)} sx={{ fontWeight: 700 }}>
          Tambah Add-on
        </Button>
      </Box>

      <Alert severity="info" sx={{ my: 2 }}>
        Setelah dibuat, buka <strong>Produk → Edit</strong> dan centang add-on yang boleh
        ditawarkan produk tersebut.
      </Alert>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

      {showAdd && (
        <Card sx={{ mb: 2 }}>
          <CardContent>
            <Typography variant="h6" fontWeight={700} mb={2}>Add-on Baru</Typography>
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              <TextField
                label="Nama"
                size="small"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                sx={{ flex: 1, minWidth: 200 }}
              />
              <TextField
                label="Harga Jual (Rp)"
                size="small"
                type="number"
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                sx={{ width: 170 }}
              />
              <TextField
                label="HPP / Modal (Rp)"
                size="small"
                type="number"
                value={newCost}
                onChange={(e) => setNewCost(e.target.value)}
                sx={{ width: 170 }}
                helperText={newPrice !== '' && newCost !== '' ? `Margin ${formatRupiah(margin(newPrice, newCost))}` : ' '}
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
              <TableCell sx={{ fontWeight: 700 }}>Nama</TableCell>
              <TableCell sx={{ fontWeight: 700 }} align="right">Harga</TableCell>
              <TableCell sx={{ fontWeight: 700 }} align="right">HPP</TableCell>
              <TableCell sx={{ fontWeight: 700 }} align="right">Margin</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Dipakai Produk</TableCell>
              <TableCell sx={{ fontWeight: 700 }} align="center">Aktif</TableCell>
              <TableCell sx={{ fontWeight: 700 }} align="right">Aksi</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 6 }}><CircularProgress /></TableCell>
              </TableRow>
            ) : addons?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 6, color: 'text.secondary' }}>
                  Belum ada add-on
                </TableCell>
              </TableRow>
            ) : addons?.map((a) => (
              <TableRow key={a.id} hover sx={{ '&:nth-of-type(even)': { bgcolor: '#FFFAF5' } }}>
                <TableCell>
                  {editId === a.id ? (
                    <TextField size="small" value={editName} onChange={(e) => setEditName(e.target.value)} />
                  ) : (
                    <Typography variant="body2" fontWeight={600}>{a.name}</Typography>
                  )}
                </TableCell>
                <TableCell align="right">
                  {editId === a.id ? (
                    <TextField
                      size="small" type="number" value={editPrice}
                      onChange={(e) => setEditPrice(e.target.value)} sx={{ width: 130 }}
                    />
                  ) : (
                    <Typography variant="body2">{formatRupiah(Number(a.price))}</Typography>
                  )}
                </TableCell>
                <TableCell align="right">
                  {editId === a.id ? (
                    <TextField
                      size="small" type="number" value={editCost}
                      onChange={(e) => setEditCost(e.target.value)} sx={{ width: 130 }}
                    />
                  ) : (
                    <Typography variant="body2" color="text.secondary">
                      {formatRupiah(Number(a.cost_price))}
                    </Typography>
                  )}
                </TableCell>
                <TableCell align="right">
                  <Typography variant="body2" color="success.main" fontWeight={600}>
                    {formatRupiah(Number(a.price) - Number(a.cost_price))}
                  </Typography>
                </TableCell>
                <TableCell>
                  {a.products?.length ? (
                    <Tooltip title={a.products.map((p) => p.name).join(', ')}>
                      <Chip label={`${a.products.length} produk`} size="small" variant="outlined" />
                    </Tooltip>
                  ) : (
                    <Typography variant="caption" color="text.disabled">Belum dipakai</Typography>
                  )}
                </TableCell>
                <TableCell align="center">
                  <Switch
                    size="small"
                    checked={!!a.is_active}
                    onChange={() => toggleActive.mutate(a)}
                  />
                </TableCell>
                <TableCell align="right">
                  {editId === a.id ? (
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
                      <IconButton size="small" color="primary" onClick={() => startEdit(a)}>
                        <Edit fontSize="small" />
                      </IconButton>
                      <IconButton size="small" color="error" onClick={() => setDeleteId(a.id)}>
                        <Delete fontSize="small" />
                      </IconButton>
                    </>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={deleteId !== null} onClose={() => setDeleteId(null)}>
        <DialogTitle>Hapus Add-on?</DialogTitle>
        <DialogContent>
          <Typography>Add-on ini akan dilepas dari semua produk yang menawarkannya. Lanjutkan?</Typography>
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

export default AddonsPage;
