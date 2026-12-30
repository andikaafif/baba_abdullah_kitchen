import React from 'react';
import {
  Box,
  Chip,
  Dialog,
  DialogContent,
  Drawer,
  Button,
  IconButton,
  Typography,
  Select,
  MenuItem as MuiMenuItem,
  FormControl,
  InputLabel,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import type { MenuItem, MenuVariant } from '../../types';
import { formatRupiah } from '../../utils/format';

interface QuickViewDialogProps {
  open: boolean;
  onClose: () => void;
  item: MenuItem;
  categoryBg: string;
  selectedVariant?: MenuVariant;
  onSelectVariant: (v: MenuVariant) => void;
  quantity: number;
  onQuantityChange: (q: number) => void;
  availableUnits: number;
  perSale: number;
  hasVariants: boolean;
  isOutOfStock: boolean;
  isDisabled: boolean;
  storeClosed?: boolean;
  onAddToCart: () => void;
}

/**
 * Quick view: the same controls the card already owns, shown larger with room
 * for the full description. Both views read and write one selection, so neither
 * can send a different variant than the card displays.
 *
 * Presentation follows the device: a bottom sheet that slides up on mobile
 * (thumb reach), a centred dialog on desktop.
 */
const QuickViewDialog: React.FC<QuickViewDialogProps> = ({
  open,
  onClose,
  item,
  categoryBg,
  selectedVariant,
  onSelectVariant,
  quantity,
  onQuantityChange,
  availableUnits,
  perSale,
  hasVariants,
  isOutOfStock,
  isDisabled,
  storeClosed,
  onAddToCart,
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const stockLine = !hasVariants
    ? 'Produk ini belum punya varian.'
    : isOutOfStock
      ? selectedVariant?.oosMessage || 'Stok sedang habis.'
      : `Tersisa ${availableUnits} ${perSale > 1 ? 'porsi' : 'item'}${
          perSale > 1 ? ` · ${selectedVariant?.stock} pcs` : ''
        }`;

  const body = (
    <>
      <Box sx={{ position: 'relative', }}>
        <Box
          component="img"
          src={item.image}
          alt={item.name}
          sx={{
            width: '100%',
            height: isMobile ? 180 : 260,
            objectFit: 'cover',
            display: 'block',
            // The sheet's rounded corners need the photo to follow them.
            borderTopLeftRadius: isMobile ? '16px' : 0,
            borderTopRightRadius: isMobile ? '16px' : 0,
          }}
        />
        <IconButton
          onClick={onClose}
          aria-label="Tutup quick view"
          sx={{
            position: 'absolute',
            // Clears the drag handle on mobile.
            top: isMobile ? 24 : 8,
            right: 8,
            bgcolor: 'rgba(0,0,0,0.45)',
            color: '#fff',
            '&:hover': { bgcolor: 'rgba(0,0,0,0.62)' },
          }}
        >
          <CloseIcon />
        </IconButton>
        <Box
          sx={{
            position: 'absolute',
            bottom: 8,
            left: 8,
            display: 'flex',
            gap: 1,
            flexWrap: 'wrap',
          }}
        >
          <Chip
            label={item.category}
            size="small"
            sx={{ bgcolor: categoryBg, color: '#fff', fontWeight: 700, fontSize: '0.7rem' }}
          />
          {item.subcategory && (
            <Chip
              label={item.subcategory}
              size="small"
              sx={{
                bgcolor: 'rgba(255,255,255,0.92)',
                color: categoryBg,
                fontWeight: 700,
                fontSize: '0.7rem',
              }}
            />
          )}
        </Box>
      </Box>

        <Box sx={{ p: 3 }}>
          <Typography variant="h5" fontWeight={700} gutterBottom>
            {item.name}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7, mb: 2.5 }}>
            {item.description || 'Belum ada deskripsi untuk produk ini.'}
          </Typography>

          <FormControl fullWidth size="small" disabled={!hasVariants} sx={{ mb: 2 }}>
            <InputLabel id={`qv-variant-label-${item.id}`}>Pilih Varian</InputLabel>
            <Select
              labelId={`qv-variant-label-${item.id}`}
              value={selectedVariant?.label ?? ''}
              label="Pilih Varian"
              onChange={(e) => {
                const v = item.variants.find((variant) => variant.label === e.target.value);
                if (v) onSelectVariant(v);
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

          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap' }}>
            <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
              <Typography variant="h5" fontWeight={700} color="primary">
                {selectedVariant ? formatRupiah(selectedVariant.price) : '—'}
              </Typography>
              {selectedVariant?.originalPrice != null && selectedVariant.originalPrice !== selectedVariant.price && (
                <Typography variant="body2" color="text.secondary" sx={{ textDecoration: 'line-through' }}>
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
              }}
            >
              <IconButton
                size="small"
                onClick={() => onQuantityChange(Math.max(1, quantity - 1))}
                aria-label="Kurangi jumlah"
              >
                <RemoveIcon fontSize="small" />
              </IconButton>
              <Typography fontWeight={600} minWidth={32} textAlign="center">
                {quantity}
              </Typography>
              <IconButton
                size="small"
                onClick={() => onQuantityChange(Math.min(availableUnits, quantity + 1))}
                disabled={quantity >= availableUnits}
                aria-label="Tambah jumlah"
              >
                <AddIcon fontSize="small" />
              </IconButton>
            </Box>
          </Box>

          <Typography
            variant="caption"
            color={isOutOfStock || !hasVariants ? 'error' : 'text.secondary'}
            display="block"
            sx={{ mt: 1.5 }}
          >
            {stockLine}
          </Typography>

          <Button
            variant="contained"
            fullWidth
            startIcon={<AddShoppingCartIcon />}
            onClick={onAddToCart}
            disabled={isDisabled}
            aria-label={`Tambah ${item.name} ke keranjang`}
            sx={{ mt: 2.5 }}
          >
            {storeClosed ? 'Toko Tutup' : isOutOfStock ? 'Stok Habis' : 'Tambah ke Keranjang'}
          </Button>

        {/* Keeps the sheet's bottom clear of the phone's home indicator. */}
        {isMobile && <Box sx={{ height: 'env(safe-area-inset-bottom)' }} />}
      </Box>
    </>
  );

  if (isMobile) {
    return (
      <Drawer
        anchor="bottom"
        open={open}
        onClose={onClose}
        slotProps={{
          paper: {
            sx: {
              borderTopLeftRadius: '16px',
              borderTopRightRadius: '16px',
              maxHeight: '90vh',
              overflowY: 'auto',
            },
          },
        }}
      >
        {/* Drag handle, so the sheet reads as dismissible by swipe and tap. */}
        <Box
          sx={{
            position: 'sticky',
            top: 0,
            zIndex: 2,
            display: 'flex',
            justifyContent: 'center',
            pt: 1,
            pb: 0.5,
            bgcolor: 'background.paper',
          }}
        >
          <Box sx={{ width: 40, height: 4, borderRadius: 2, bgcolor: 'divider' }} />
        </Box>
        <Box sx={{ pt: 1 }}>{body}</Box>
      </Drawer>
    );
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      slotProps={{ paper: { sx: { borderRadius: 2, overflow: 'hidden' } } }}
    >
      <DialogContent sx={{ p: 0 }}>{body}</DialogContent>
    </Dialog>
  );
};

export default QuickViewDialog;
