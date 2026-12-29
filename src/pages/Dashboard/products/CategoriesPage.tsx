import React, { useState } from 'react';
import {
  Box, Typography, Button, Card, CardContent, TextField, Table,
  TableBody, TableCell, TableContainer, TableHead, TableRow, Paper,
  IconButton, Dialog, DialogTitle, DialogContent, DialogActions,
  CircularProgress, Alert, Chip, Tooltip, Switch, Collapse,
  Select, MenuItem, FormControl, InputLabel,
} from '@mui/material';
import {
  Add, Edit, Delete, Save, Close, ExpandMore, ExpandLess,
  SubdirectoryArrowRight as SubIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { categoryApi, subcategoryApi, type Category, type Subcategory } from '../../../services/productApi';

const toSlug = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const CategoriesPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState<Set<number>>(new Set());

  // --- category add/edit state ---
  const [showAddCat, setShowAddCat] = useState(false);
  const [newName, setNewName] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [editCatId, setEditCatId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  const [editSlug, setEditSlug] = useState('');
  const [deleteCatId, setDeleteCatId] = useState<number | null>(null);

  // --- subcategory add/edit state ---
  const [addSubFor, setAddSubFor] = useState<number | null>(null);
  const [subName, setSubName] = useState('');
  const [subSlug, setSubSlug] = useState('');
  const [subCategoryId, setSubCategoryId] = useState<string>('');
  const [editSubId, setEditSubId] = useState<number | null>(null);
  const [editSubName, setEditSubName] = useState('');
  const [editSubSlug, setEditSubSlug] = useState('');
  const [deleteSubId, setDeleteSubId] = useState<number | null>(null);

  const { data: categories, isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoryApi.list().then((r) => r.data),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['categories'] });

  const createCat = useMutation({
    mutationFn: () => categoryApi.create({ name: newName, slug: newSlug || toSlug(newName) }),
    onSuccess: () => { invalidate(); setNewName(''); setNewSlug(''); setShowAddCat(false); },
    onError: () => setError('Gagal menambah kategori'),
  });

  const updateCat = useMutation({
    // Send the other fields too: the row would otherwise lose its sort order.
    mutationFn: () => {
      const cat = categories?.find((c) => c.id === editCatId);
      return categoryApi.update(editCatId!, {
        name: editName,
        slug: editSlug,
        sort_order: cat?.sort_order,
        is_active: cat?.is_active,
      });
    },
    onSuccess: () => { invalidate(); setEditCatId(null); },
    onError: () => setError('Gagal update kategori'),
  });

  const toggleCatActive = useMutation({
    mutationFn: ({ id, is_active, name, slug, sort_order }: {
      id: number; is_active: number; name: string; slug: string; sort_order: number;
    }) => categoryApi.update(id, { name, slug, is_active, sort_order }),
    onSuccess: invalidate,
    onError: () => setError('Gagal mengubah status kategori'),
  });

  const deleteCat = useMutation({
    mutationFn: (id: number) => categoryApi.delete(id),
    onSuccess: () => { invalidate(); setDeleteCatId(null); },
    onError: (e: any) =>
      setError(e?.response?.data?.error ?? 'Kategori masih dipakai produk.'),
  });

  const createSub = useMutation({
    mutationFn: () => subcategoryApi.create({
      category_id: subCategoryId,
      name: subName,
      slug: subSlug || toSlug(subName),
    }),
    onSuccess: () => { invalidate(); setSubName(''); setSubSlug(''); setAddSubFor(null); },
    onError: () => setError('Gagal menambah subkategori'),
  });

  const updateSub = useMutation({
    // Preserve the row's sort order and active flag on a plain rename.
    mutationFn: () => {
      const s = (categories ?? [])
        .flatMap((c) => c.subcategories ?? [])
        .find((x) => x.id === editSubId);
      return subcategoryApi.update(editSubId!, {
        category_id: subCategoryId,
        name: editSubName,
        slug: editSubSlug,
        sort_order: s?.sort_order,
        is_active: s?.is_active,
      });
    },
    onSuccess: () => { invalidate(); setEditSubId(null); },
    onError: () => setError('Gagal update subkategori'),
  });

  const deleteSub = useMutation({
    mutationFn: (id: number) => subcategoryApi.delete(id),
    onSuccess: () => { invalidate(); setDeleteSubId(null); },
    onError: () => setError('Gagal menghapus subkategori'),
  });

  const toggleExpanded = (id: number) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const startEditCat = (c: Category) => {
    setEditCatId(c.id); setEditName(c.name); setEditSlug(c.slug);
  };

  const openAddSub = (catId: number) => {
    setAddSubFor(catId); setSubCategoryId(String(catId));
    setSubName(''); setSubSlug('');
    setEditSubId(null);
  };

  const startEditSub = (s: Subcategory) => {
    setEditSubId(s.id); setEditSubName(s.name); setEditSubSlug(s.slug);
    setSubCategoryId(String(s.category_id));
    setAddSubFor(null);
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
        <Box>
          <Typography variant="h5" fontWeight={700}>Kategori &amp; Subkategori</Typography>
          <Typography variant="body2" color="text.secondary">
            Kategori bisa punya subkategori; produk boleh langsung di bawah kategori.
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<Add />} onClick={() => setShowAddCat(true)} sx={{ fontWeight: 700 }}>
          Tambah Kategori
        </Button>
      </Box>

      <Alert severity="info" sx={{ mb: 2, mt: 2 }}>
        Subkategori bersifat opsional — contoh: <strong>Dimsum</strong> → <em>Original</em>, <em>Mentai</em>.
        Kategori seperti <strong>Minuman</strong> biasanya tidak perlu subkategori.
      </Alert>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

      {/* Add category */}
      {showAddCat && (
        <Card sx={{ mb: 2 }}>
          <CardContent>
            <Typography variant="h6" fontWeight={700} mb={2}>Kategori Baru</Typography>
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              <TextField
                label="Nama"
                size="small"
                value={newName}
                onChange={(e) => { setNewName(e.target.value); setNewSlug(toSlug(e.target.value)); }}
                sx={{ flex: 1 }}
              />
              <TextField
                label="Slug"
                size="small"
                value={newSlug}
                onChange={(e) => setNewSlug(e.target.value)}
                sx={{ flex: 1 }}
              />
              <Button
                variant="contained"
                startIcon={<Save />}
                onClick={() => createCat.mutate()}
                disabled={createCat.isPending || !newName}
              >
                Simpan
              </Button>
              <Button variant="outlined" startIcon={<Close />} onClick={() => setShowAddCat(false)}>Batal</Button>
            </Box>
          </CardContent>
        </Card>
      )}

      <TableContainer component={Paper} sx={{ borderRadius: '12px' }}>
        <Table>
          <TableHead>
            <TableRow sx={{ bgcolor: '#FFF3E0' }}>
              <TableCell sx={{ fontWeight: 700, width: 48 }} />
              <TableCell sx={{ fontWeight: 700 }}>Kategori</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Slug</TableCell>
              <TableCell sx={{ fontWeight: 700 }} align="center">Produk</TableCell>
              <TableCell sx={{ fontWeight: 700 }} align="center">Subkategori</TableCell>
              <TableCell sx={{ fontWeight: 700 }} align="center">Aktif</TableCell>
              <TableCell sx={{ fontWeight: 700 }} align="right">Aksi</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 6 }}><CircularProgress /></TableCell>
              </TableRow>
            ) : categories?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 6, color: 'text.secondary' }}>
                  Belum ada kategori
                </TableCell>
              </TableRow>
            ) : categories?.map((c) => {
              const subs = c.subcategories ?? [];
              const isOpen = expanded.has(c.id);
              return (
                <React.Fragment key={c.id}>
                  <TableRow hover sx={{ '&:nth-of-type(even)': { bgcolor: '#FFFAF5' } }}>
                    <TableCell>
                      <IconButton
                        size="small"
                        onClick={() => toggleExpanded(c.id)}
                        disabled={subs.length === 0}
                        aria-label={`Lihat subkategori ${c.name}`}
                      >
                        {isOpen ? <ExpandLess fontSize="small" /> : <ExpandMore fontSize="small" />}
                      </IconButton>
                    </TableCell>
                    <TableCell>
                      {editCatId === c.id ? (
                        <TextField size="small" value={editName} onChange={(e) => setEditName(e.target.value)} />
                      ) : (
                        <Typography variant="body2" fontWeight={600}>{c.name}</Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      {editCatId === c.id ? (
                        <TextField size="small" value={editSlug} onChange={(e) => setEditSlug(e.target.value)} />
                      ) : (
                        <Typography variant="body2" color="text.secondary">{c.slug}</Typography>
                      )}
                    </TableCell>
                    <TableCell align="center">
                      <Chip label={c.product_count ?? 0} size="small" variant="outlined" />
                    </TableCell>
                    <TableCell align="center">
                      <Chip
                        label={subs.length}
                        size="small"
                        color={subs.length ? 'primary' : 'default'}
                        variant={subs.length ? 'filled' : 'outlined'}
                      />
                    </TableCell>
                    <TableCell align="center">
                      <Switch
                        size="small"
                        checked={!!c.is_active}
                        onChange={() =>
                          toggleCatActive.mutate({
                            id: c.id, is_active: c.is_active ? 0 : 1,
                            name: c.name, slug: c.slug, sort_order: c.sort_order,
                          })
                        }
                      />
                    </TableCell>
                    <TableCell align="right">
                      {editCatId === c.id ? (
                        <>
                          <IconButton size="small" color="primary" onClick={() => updateCat.mutate()} disabled={updateCat.isPending}>
                            <Save fontSize="small" />
                          </IconButton>
                          <IconButton size="small" onClick={() => setEditCatId(null)}>
                            <Close fontSize="small" />
                          </IconButton>
                        </>
                      ) : (
                        <>
                          <Tooltip title="Tambah subkategori">
                            <IconButton size="small" color="primary" onClick={() => openAddSub(c.id)}>
                              <SubIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <IconButton size="small" color="primary" onClick={() => startEditCat(c)}>
                            <Edit fontSize="small" />
                          </IconButton>
                          <IconButton size="small" color="error" onClick={() => setDeleteCatId(c.id)}>
                            <Delete fontSize="small" />
                          </IconButton>
                        </>
                      )}
                    </TableCell>
                  </TableRow>

                  {/* Subcategories + inline add form */}
                  <TableRow>
                    <TableCell colSpan={7} sx={{ p: 0, borderBottom: isOpen ? undefined : 'none' }}>
                      <Collapse in={isOpen} timeout="auto" unmountOnExit>
                        <Box sx={{ bgcolor: '#FFFDF9', py: 1.5, pl: 6, pr: 2 }}>
                          {subs.map((s) => (
                            <Box
                              key={s.id}
                              sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 0.75 }}
                            >
                              <SubIcon sx={{ fontSize: 16, color: 'text.disabled' }} />
                              {editSubId === s.id ? (
                                <>
                                  <TextField
                                    size="small"
                                    label="Nama"
                                    value={editSubName}
                                    onChange={(e) => setEditSubName(e.target.value)}
                                    sx={{ width: 200 }}
                                  />
                                  <TextField
                                    size="small"
                                    label="Slug"
                                    value={editSubSlug}
                                    onChange={(e) => setEditSubSlug(e.target.value)}
                                    sx={{ width: 180 }}
                                  />
                                  <IconButton size="small" color="primary" onClick={() => updateSub.mutate()}>
                                    <Save fontSize="small" />
                                  </IconButton>
                                  <IconButton size="small" onClick={() => setEditSubId(null)}>
                                    <Close fontSize="small" />
                                  </IconButton>
                                </>
                              ) : (
                                <>
                                  <Typography variant="body2" sx={{ minWidth: 160 }}>{s.name}</Typography>
                                  <Typography variant="caption" color="text.secondary" sx={{ minWidth: 120 }}>
                                    {s.slug}
                                  </Typography>
                                  <Chip
                                    label={`${s.product_count ?? 0} produk`}
                                    size="small"
                                    variant="outlined"
                                    sx={{ height: 20, fontSize: '0.7rem' }}
                                  />
                                  <Box sx={{ flex: 1 }} />
                                  <IconButton size="small" color="primary" onClick={() => startEditSub(s)}>
                                    <Edit sx={{ fontSize: 16 }} />
                                  </IconButton>
                                  <IconButton size="small" color="error" onClick={() => setDeleteSubId(s.id)}>
                                    <Delete sx={{ fontSize: 16 }} />
                                  </IconButton>
                                </>
                              )}
                            </Box>
                          ))}

                          {subs.length === 0 && addSubFor !== c.id && (
                            <Typography variant="caption" color="text.secondary">
                              Belum ada subkategori untuk kategori ini.
                            </Typography>
                          )}

                          {addSubFor === c.id && (
                            <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', mt: 1, flexWrap: 'wrap' }}>
                              <TextField
                                size="small"
                                label="Nama subkategori"
                                value={subName}
                                onChange={(e) => { setSubName(e.target.value); setSubSlug(toSlug(e.target.value)); }}
                                sx={{ width: 200 }}
                              />
                              <TextField
                                size="small"
                                label="Slug"
                                value={subSlug}
                                onChange={(e) => setSubSlug(e.target.value)}
                                sx={{ width: 180 }}
                              />
                              <FormControl size="small" sx={{ minWidth: 160 }}>
                                <InputLabel>Kategori induk</InputLabel>
                                <Select
                                  label="Kategori induk"
                                  value={subCategoryId}
                                  onChange={(e) => setSubCategoryId(e.target.value as string)}
                                >
                                  {categories?.map((cat) => (
                                    <MenuItem key={cat.id} value={String(cat.id)}>{cat.name}</MenuItem>
                                  ))}
                                </Select>
                              </FormControl>
                              <Button
                                size="small"
                                variant="contained"
                                startIcon={<Save />}
                                onClick={() => createSub.mutate()}
                                disabled={createSub.isPending || !subName}
                              >
                                Simpan
                              </Button>
                              <Button size="small" variant="outlined" onClick={() => setAddSubFor(null)}>Batal</Button>
                            </Box>
                          )}

                          {subs.length > 0 && addSubFor !== c.id && (
                            <Button
                              size="small"
                              startIcon={<Add />}
                              onClick={() => openAddSub(c.id)}
                              sx={{ mt: 1 }}
                            >
                              Tambah Subkategori
                            </Button>
                          )}
                        </Box>
                      </Collapse>
                    </TableCell>
                  </TableRow>
                </React.Fragment>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Delete category */}
      <Dialog open={deleteCatId !== null} onClose={() => setDeleteCatId(null)}>
        <DialogTitle>Hapus Kategori?</DialogTitle>
        <DialogContent>
          <Typography>
            Subkategori di dalamnya ikut terhapus. Kategori yang masih dipakai produk tidak bisa dihapus.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteCatId(null)}>Batal</Button>
          <Button
            color="error"
            variant="contained"
            disabled={deleteCat.isPending}
            onClick={() => deleteCatId && deleteCat.mutate(deleteCatId)}
          >
            {deleteCat.isPending ? <CircularProgress size={20} color="inherit" /> : 'Hapus'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete subcategory */}
      <Dialog open={deleteSubId !== null} onClose={() => setDeleteSubId(null)}>
        <DialogTitle>Hapus Subkategori?</DialogTitle>
        <DialogContent>
          <Typography>Produk di dalamnya tetap ada dan pindah ke level kategori. Lanjutkan?</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteSubId(null)}>Batal</Button>
          <Button
            color="error"
            variant="contained"
            disabled={deleteSub.isPending}
            onClick={() => deleteSubId && deleteSub.mutate(deleteSubId)}
          >
            {deleteSub.isPending ? <CircularProgress size={20} color="inherit" /> : 'Hapus'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default CategoriesPage;
