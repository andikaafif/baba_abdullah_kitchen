import React from 'react';
import {
  Box,
  Container,
  Typography,
  Button,
  Paper,
  Divider,
  Avatar,
  Chip,
  IconButton,
  Grid,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import { useNavigate } from 'react-router-dom';
import { useCartStore } from '../../store/cartStore';
import { formatRupiah, variantUnitsLeft } from '../../utils/format';

const CartPage: React.FC = () => {
  const navigate = useNavigate();
  const { items, removeItem, updateQty, totalPrice } = useCartStore();

  if (items.length === 0) {
    return (
      <Container maxWidth="sm" sx={{ py: 8, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <ShoppingCartOutlinedIcon sx={{ fontSize: 72, color: 'text.disabled', mb: 2 }} />
        <Typography variant="h5" fontWeight={700} gutterBottom>
          Keranjang Kosong
        </Typography>
        <Typography color="text.secondary" mb={3}>
          Yuk, pilih menu favoritmu!
        </Typography>
        <Button variant="contained" onClick={() => navigate('/menu')} aria-label="Ke menu">
          Ke Menu
        </Button>
      </Container>
    );
  }

  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 }, pb: { xs: 14, md: 8 } }}>
      <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.5, mb: 3, flexWrap: 'wrap' }}>
        <Typography variant="h5" fontWeight={700}>
          Keranjang Belanja
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {itemCount} item
        </Typography>
      </Box>

      {/* Two columns on desktop (items + summary); one column on mobile. */}
      <Grid container spacing={{ xs: 2, md: 3 }}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Paper sx={{ p: { xs: 2, md: 3 }, borderRadius: 3 }}>
            {items.map((item, index) => (
              <Box key={item.id}>
                {index > 0 && <Divider sx={{ my: 2 }} />}
                <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
                  <Avatar
                    src={item.image}
                    variant="rounded"
                    sx={{ width: 72, height: 72, borderRadius: 2, flexShrink: 0 }}
                  />
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="subtitle1" fontWeight={600} noWrap>
                      {item.name}
                    </Typography>
                    <Chip
                      label={`${item.variant.label} (${item.variant.pcs})`}
                      size="small"
                      sx={{ height: 22, fontSize: '0.7rem', mt: 0.5 }}
                    />
                    <Typography variant="body2" color="text.secondary" mt={0.75}>
                      {formatRupiah(item.variant.price)} / item
                    </Typography>

                    {/* Quantity and line price sit under the item on mobile... */}
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 2,
                        mt: 1.5,
                        flexWrap: 'wrap',
                      }}
                    >
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          border: '1px solid',
                          borderColor: 'divider',
                          borderRadius: 2,
                        }}
                      >
                        <IconButton
                          size="small"
                          onClick={() => updateQty(item.id, item.quantity - 1)}
                          aria-label="Kurangi jumlah"
                        >
                          <RemoveIcon fontSize="small" />
                        </IconButton>
                        <Typography
                          sx={{ px: 1.5, minWidth: 28, textAlign: 'center' }}
                          variant="body2"
                          fontWeight={600}
                        >
                          {item.quantity}
                        </Typography>
                        <IconButton
                          size="small"
                          onClick={() => updateQty(item.id, item.quantity + 1)}
                          disabled={item.quantity >= variantUnitsLeft(item.variant)}
                          aria-label="Tambah jumlah"
                        >
                          <AddIcon fontSize="small" />
                        </IconButton>
                      </Box>
                      <Typography variant="subtitle1" fontWeight={700} color="primary">
                        {formatRupiah(item.variant.price * item.quantity)}
                      </Typography>
                    </Box>
                  </Box>
                  <IconButton
                    size="small"
                    color="error"
                    onClick={() => removeItem(item.id)}
                    aria-label={`Hapus ${item.name} dari keranjang`}
                    sx={{ flexShrink: 0 }}
                  >
                    <DeleteOutlineIcon fontSize="small" />
                  </IconButton>
                </Box>
              </Box>
            ))}
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Paper
            sx={{
              p: { xs: 2, md: 3 },
              borderRadius: 3,
              // Summary stays in view while the item list scrolls on desktop.
              position: { md: 'sticky' },
              top: { md: 96 },
            }}
          >
            <Typography variant="h6" fontWeight={700} mb={2}>
              Ringkasan Pesanan
            </Typography>

            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body2" color="text.secondary">
                Subtotal ({itemCount} item)
              </Typography>
              <Typography variant="body2" fontWeight={600}>
                {formatRupiah(totalPrice())}
              </Typography>
            </Box>
            <Typography variant="caption" color="text.secondary">
              Ongkos kirim dihitung saat checkout.
            </Typography>

            <Divider sx={{ my: 2 }} />

            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <Typography variant="subtitle1" fontWeight={700}>
                Total
              </Typography>
              <Typography variant="h6" fontWeight={700} color="primary">
                {formatRupiah(totalPrice())}
              </Typography>
            </Box>

            <Button
              variant="contained"
              fullWidth
              onClick={() => navigate('/checkout')}
              aria-label="Lanjut ke checkout"
              sx={{ mt: 2.5 }}
            >
              Lanjut ke Checkout
            </Button>
            <Button
              variant="outlined"
              fullWidth
              onClick={() => navigate('/menu')}
              aria-label="Lanjut belanja"
              sx={{ mt: 1 }}
            >
              Lanjut Belanja
            </Button>
          </Paper>
        </Grid>
      </Grid>
    </Container>
  );
};

export default CartPage;
