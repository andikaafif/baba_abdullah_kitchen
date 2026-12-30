import React, { useState } from 'react';
import {
  Box, Typography, Card, CardContent, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Paper, Button, TextField,
  Dialog, DialogTitle, DialogContent, DialogActions, IconButton,
  ToggleButton, ToggleButtonGroup, CircularProgress, Chip, TablePagination,
} from '@mui/material';
import { Add, Delete } from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { expenseApi, type ExpensePeriod, type ExpenseSummary } from '../../../services/expenseApi';

const formatRp = (n: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);

function getDefaultRange(period: ExpensePeriod) {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const toStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (period === 'daily') from.setDate(from.getDate() - 29);
  else if (period === 'weekly') from.setDate(from.getDate() - 83);
  else from.setMonth(from.getMonth() - 11);
  const fromStr = `${from.getFullYear()}-${pad(from.getMonth() + 1)}-${pad(from.getDate())}`;
  return { from: fromStr, to: toStr };
}

const pad2 = (n: number) => String(n).padStart(2, '0');

/**
 * A daily bucket label is a plain date, so the card shows that business day.
 * Weekly ("2026-W49") and monthly ("2026-07") labels are not dates, so those
 * cards fall back to the timestamp of the last entry in the bucket.
 */
function formatBucketLabel(s: ExpenseSummary) {
  const isPlainDate = /^\d{4}-\d{2}-\d{2}$/.test(s.period_label);
  const raw = isPlainDate ? s.period_label : s.last_entry_at || s.period_label;
  const d = new Date(raw);
  const date = `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
  return isPlainDate ? date : `${date} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

const formatDateTime = (value: string) => {
  const d = new Date(value);
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

const formatDateOnly = (value: string) => {
  const d = new Date(value);
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
};

const ExpensesPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [period, setPeriod] = useState<ExpensePeriod>('daily');
  const [dialogOpen, setDialogOpen] = useState(false);
  // expense_date is optional; '' means "use the record date", which the API accepts.
  const emptyForm = { purpose: '', quantity: 1, original_price: 0, expense_date: '' };
  const [form, setForm] = useState(emptyForm);
  const [page, setPage] = useState(0);
  const rowsPerPage = 15;
  const defaultRange = getDefaultRange(period);
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const from = customFrom || defaultRange.from;
  const to = customTo || defaultRange.to;

  const { data: expenses, isLoading } = useQuery({
    queryKey: ['expenses', from, to],
    queryFn: () => expenseApi.list(from, to).then(r => r.data),
  });

  const { data: summary } = useQuery({
    queryKey: ['expenses-summary', period, from, to],
    queryFn: () => expenseApi.summary(period, from, to).then(r => r.data),
  });

  const createMutation = useMutation({
    mutationFn: expenseApi.create,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['expenses'] }); queryClient.invalidateQueries({ queryKey: ['expenses-summary'] }); setDialogOpen(false); setForm(emptyForm); },
  });

  const deleteMutation = useMutation({
    mutationFn: expenseApi.remove,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['expenses'] }); queryClient.invalidateQueries({ queryKey: ['expenses-summary'] }); },
  });

  const totalExpense = expenses?.reduce((sum, e) => sum + Number(e.expense_cost), 0) ?? 0;

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h5" fontWeight={700}>Laporan Pengeluaran</Typography>
          <Typography variant="body2" color="text.secondary">Kelola dan pantau pengeluaran bisnis</Typography>
        </Box>
        <Button variant="contained" startIcon={<Add />} onClick={() => setDialogOpen(true)} sx={{ fontWeight: 700 }}>
          Tambah Pengeluaran
        </Button>
      </Box>

      {/* Period filter + Date range */}
      <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
        <ToggleButtonGroup value={period} exclusive onChange={(_e, v) => { if (v) { setPeriod(v); setCustomFrom(''); setCustomTo(''); setPage(0); } }} size="small">
          <ToggleButton value="daily">Harian</ToggleButton>
          <ToggleButton value="weekly">Mingguan</ToggleButton>
          <ToggleButton value="monthly">Bulanan</ToggleButton>
        </ToggleButtonGroup>
        <TextField
          label="Dari"
          type="date"
          size="small"
          value={customFrom || from}
          onChange={(e) => { setCustomFrom(e.target.value); setPage(0); }}
          slotProps={{ inputLabel: { shrink: true } }}
          sx={{ width: 160 }}
        />
        <TextField
          label="Sampai"
          type="date"
          size="small"
          value={customTo || to}
          onChange={(e) => { setCustomTo(e.target.value); setPage(0); }}
          slotProps={{ inputLabel: { shrink: true } }}
          sx={{ width: 160 }}
        />
        {(customFrom || customTo) && (
          <Button size="small" variant="outlined" onClick={() => { setCustomFrom(''); setCustomTo(''); setPage(0); }}>
            Reset
          </Button>
        )}
        <Chip label={`Total: ${formatRp(totalExpense)}`} color="error" variant="outlined" sx={{ fontWeight: 700 }} />
      </Box>

      {/* Summary cards */}
      {summary && summary.length > 0 && (
        <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
          {summary.slice(-5).map((s) => (
            <Card key={s.period_label} sx={{ minWidth: 150, flex: '1 1 150px' }}>
              <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
                <Typography variant="caption" color="text.secondary">{formatBucketLabel(s)}</Typography>
                <Typography variant="subtitle1" fontWeight={700}>{formatRp(s.total_expense)}</Typography>
                <Typography variant="caption" color="text.secondary">{s.item_count} item</Typography>
              </CardContent>
            </Card>
          ))}
        </Box>
      )}

      {/* Table */}
      {isLoading ? <CircularProgress /> : (
        <TableContainer component={Paper}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Keperluan</TableCell>
                <TableCell align="right">Qty</TableCell>
                <TableCell align="right">Harga Satuan</TableCell>
                <TableCell align="right">Biaya</TableCell>
                <TableCell align="right">Tanggal</TableCell>
                <TableCell align="center">Aksi</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {expenses?.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage).map((e) => (
                <TableRow key={e.id}>
                  <TableCell>{e.purpose}</TableCell>
                  <TableCell align="right">{e.quantity}</TableCell>
                  <TableCell align="right">{formatRp(e.original_price)}</TableCell>
                  <TableCell align="right">{formatRp(e.expense_cost)}</TableCell>
                  <TableCell align="right">
                    {e.expense_date ? formatDateOnly(e.expense_date) : formatDateTime(e.created_at)}
                  </TableCell>
                  <TableCell align="center">
                    <IconButton size="small" color="error" onClick={() => deleteMutation.mutate(e.id)}>
                      <Delete fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
              {(!expenses || expenses.length === 0) && (
                <TableRow><TableCell colSpan={6} align="center">Belum ada data pengeluaran</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
          <TablePagination
            component="div"
            count={expenses?.length ?? 0}
            page={page}
            onPageChange={(_e, p) => setPage(p)}
            rowsPerPage={rowsPerPage}
            rowsPerPageOptions={[15]}
          />
        </TableContainer>
      )}

      {/* Add dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Tambah Pengeluaran</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '8px !important' }}>
          <TextField label="Keperluan" value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} fullWidth />
          <TextField label="Jumlah Beli" type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} fullWidth />
          <TextField label="Harga Satuan (Rp)" type="number" value={form.original_price} onChange={(e) => setForm({ ...form, original_price: Number(e.target.value) })} fullWidth />
          <TextField
            label="Tanggal Pengeluaran (opsional)"
            type="date"
            value={form.expense_date}
            onChange={(e) => setForm({ ...form, expense_date: e.target.value })}
            slotProps={{ inputLabel: { shrink: true } }}
            helperText="Kosongkan bila ingin memakai tanggal input."
            fullWidth
          />
          <Typography variant="body2" color="text.secondary">
            Biaya: {formatRp(form.original_price * form.quantity)}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Batal</Button>
          <Button variant="contained" onClick={() => createMutation.mutate({ ...form, expense_date: form.expense_date || null })} disabled={!form.purpose || !form.quantity || !form.original_price}>
            Simpan
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ExpensesPage;
