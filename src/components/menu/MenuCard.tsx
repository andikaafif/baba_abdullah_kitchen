import React, { useState } from 'react';
import {
  Card,
  CardMedia,
  CardContent,
  CardActions,
  Typography,
  Button,
  Box,
  Chip,
  IconButton,
  Select,
  MenuItem as MuiMenuItem,
  FormControl,
  InputLabel,
  Snackbar,
  Alert,
} from '@mui/material';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import type { MenuItem, MenuVariant } from '../../types';
import { useCartStore } from '../../store/cartStore';
import { formatRupiah } from '../../utils/format';

interface MenuCardProps {
  item: MenuItem;
  storeClosed?: boolean;
}

/** Stable per-category colour, so a newly added category still gets its own. */
const CHIP_PALETTE = [
  '#4CAF50', '#FF9800', '#2196F3', '#9C27B0',
  '#8B4513', '#009688', '#E91E63', '#3F51B5',
];

function categoryColor(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return CHIP_PALETTE[h % CHIP_PALETTE.length];
}

const MenuCard: React.FC<MenuCardProps> = ({ item, storeClosed }) => {
  const addItem = useCartStore((s) => s.addItem);
  const [selectedVariant, setSelectedVariant] = useState<MenuVariant | undefined>(
    item.variants.find((v) => Math.floor((v.stock ?? 0) / Math.max(1, v.stockPerSale ?? 1)) > 0)
      ?? item.variants[0]
  );
  const [quantity, setQuantity] = useState(1);
  const [snackbarOpen, setSnackbarOpen] = useState(false);

  // Stock is counted in pieces, but the customer orders in units (packs or
  // servings), so how many units are actually orderable is stock / per-sale.
  const perSale = Math.max(1, selectedVariant?.stockPerSale ?? 1);
  const availableUnits = Math.floor((selectedVariant?.stock ?? 0) / perSale);

  // A product saved without any variant would otherwise crash on render.
  const hasVariants = item.variants.length > 0 && !!selectedVariant;
  const isOutOfStock = !hasVariants || availableUnits <= 0;
  const isDisabled = isOutOfStock || !!storeClosed;
  const hasAnyPromo = item.variants.some((v) => !!v.promoName);

  const handleAddToCart = () => {
    if (!hasVariants) return;
    addItem(item, selectedVariant!, Math.min(quantity, availableUnits));
    setSnackbarOpen(true);
    setQuantity(1);
  };

  return (
    <>
      <Card
        sx={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
          overflow: 'hidden',
          '&:hover .menu-card-image': {
            transform: 'scale(1.06)',
          },
        }}
      >
        <Box sx={{ position: 'relative', overflow: 'hidden' }}>
          <CardMedia
            component="img"
            height="200"
            image={item.image}
            alt={item.name}
            className="menu-card-image"
            sx={{ objectFit: 'cover', transition: 'transform 0.5s cubic-bezier(.4,0,.2,1)' }}
            loading="lazy"
          />
          {/* Category and subcategory sit side by side on the left; the promo
              chip is pushed to the right. Laying them out in one flex row (rather
              than positioning each chip) means they cannot overlap each other. */}
          <Box
            sx={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: 1,
              p: 1,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', minWidth: 0 }}>
              <Chip
                label={item.category}
                size="small"
                sx={{
                  bgcolor: categoryColor(item.category),
                  color: '#fff',
                  fontWeight: 700,
                  fontSize: '0.7rem',
                }}
              />
              {item.subcategory && (
                <Chip
                  label={item.subcategory}
                  size="small"
                  sx={{
                    bgcolor: 'rgba(255,255,255,0.92)',
                    color: categoryColor(item.category),
                    fontWeight: 700,
                    fontSize: '0.7rem',
                  }}
                />
              )}
            </Box>
            {hasAnyPromo && (
              <Chip
                icon={<LocalOfferIcon />}
                label="Promo"
                size="small"
                color="error"
                sx={{ fontWeight: 700, fontSize: '0.7rem', flexShrink: 0 }}
              />
            )}
          </Box>
        </Box>

        <CardContent sx={{ flex: 1 }}>
          <Typography variant="h6" fontWeight={700} gutterBottom>
            {item.name}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.5 }}>
            {item.description}
          </Typography>
        </CardContent>

        <CardActions sx={{ px: 2, pb: 2, flexDirection: 'column', gap: 1 }}>
          {!hasVariants && (
            <Alert severity="warning" sx={{ width: '100%', py: 0 }}>
              Produk ini belum punya varian.
            </Alert>
          )}
          <FormControl fullWidth size="small" sx={{ mb: 0.5 }} disabled={!hasVariants}>
            <InputLabel id={`variant-label-${item.id}`}>Pilih Varian</InputLabel>
            <Select
              labelId={`variant-label-${item.id}`}
              value={selectedVariant?.label ?? ''}
              label="Pilih Varian"
              onChange={(e) => {
                const v = item.variants.find((variant) => variant.label === e.target.value);
                if (v) {
                  setSelectedVariant(v);
                  // A smaller stock level must not keep the previous quantity.
                  const units = Math.floor((v.stock ?? 0) / Math.max(1, v.stockPerSale ?? 1));
                  setQuantity((q) => Math.max(1, Math.min(q, units || 1)));
                }
              }}
              aria-label={`Pilih varian ${item.name}`}
            >
              {item.variants.map((v) => {
                const units = Math.floor((v.stock ?? 0) / Math.max(1, v.stockPerSale ?? 1));
                return (
                  <MuiMenuItem key={v.label} value={v.label} disabled={units <= 0}>
                    {v.label} ({v.pcs}) — {formatRupiah(v.price)}
                    {v.originalPrice && v.originalPrice !== v.price && (
                      <>&nbsp;<s style={{ opacity: 0.5, fontSize: '0.85em' }}>{formatRupiah(v.originalPrice)}</s></>
                    )}
                    {units <= 0 ? ' (Habis)' : ''}
                  </MuiMenuItem>
                );
              })}
            </Select>
          </FormControl>

          <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, flexWrap: 'wrap', width: '100%', mb: 0.5 }}>
            <Typography variant="h6" color="primary" fontWeight={700}>
              {selectedVariant ? formatRupiah(selectedVariant.price) : '—'}
            </Typography>
            {selectedVariant?.originalPrice != null && selectedVariant.originalPrice !== selectedVariant.price && (
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ textDecoration: 'line-through', opacity: 0.6 }}
              >
                {formatRupiah(selectedVariant.originalPrice)}
              </Typography>
            )}
          </Box>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 2,
              width: '100%',
              justifyContent: 'space-between',
            }}
          >
            <IconButton
              size="small"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label="Kurangi jumlah"
            >
              <RemoveIcon />
            </IconButton>
            <Typography fontWeight={600} minWidth={32} textAlign="center">
              {quantity}
            </Typography>
            <IconButton
              size="small"
              onClick={() => setQuantity((q) => Math.min(availableUnits, q + 1))}
              disabled={quantity >= availableUnits}
              aria-label="Tambah jumlah"
            >
              <AddIcon />
            </IconButton>
          </Box>

          {hasVariants && !isOutOfStock && (
            <Typography variant="caption" color="text.secondary" sx={{ mt: 0.25 }}>
              Tersisa {availableUnits} {perSale > 1 ? 'porsi' : ''}
              {perSale > 1 ? ` · ${selectedVariant?.stock} pcs` : ''}
            </Typography>
          )}

          <Button
            variant="contained"
            fullWidth
            startIcon={<AddShoppingCartIcon />}
            onClick={handleAddToCart}
            disabled={isDisabled}
            aria-label={`Tambah ${item.name} ke keranjang`}
          >
            {storeClosed ? 'Toko Tutup' : isOutOfStock ? 'Stok Habis' : 'Tambah ke Keranjang'}
          </Button>

          {isOutOfStock && selectedVariant && (selectedVariant.oosMessage || selectedVariant.restockAt) && (
            <Box sx={{ width: '100%', mt: 0.5, textAlign: 'center' }}>
              {selectedVariant.oosMessage && (
                <Typography variant="caption" color="error" display="block">
                  {selectedVariant.oosMessage}
                </Typography>
              )}
              {selectedVariant.restockAt && (
                <Typography variant="caption" color="text.secondary" display="block">
                  Estimasi restock: {new Date(selectedVariant.restockAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
                </Typography>
              )}
            </Box>
          )}
        </CardActions>
      </Card>

      <Snackbar
        open={snackbarOpen}
        autoHideDuration={2500}
        onClose={() => setSnackbarOpen(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert onClose={() => setSnackbarOpen(false)} severity="success" sx={{ borderRadius: 3 }}>
          <strong>{item.name}</strong> berhasil ditambahkan ke keranjang!
        </Alert>
      </Snackbar>
    </>
  );
};

export default MenuCard;
