import React from 'react';
import { Box, Button, Typography, Paper } from '@mui/material';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import { useStickyCartStore, requestStickyAdd } from '../../store/stickyCartStore';

/**
 * Sticky add-to-cart bar. It appears on both breakpoints once a card with stock
 * is on screen, and always mirrors that card's current variant and price, so the
 * customer can add without scrolling back up. Rendered once per page.
 */
const StickyCartBar: React.FC = () => {
  const products = useStickyCartStore((s) => s.products);
  const activeId = useStickyCartStore((s) => s.activeId);
  const product = activeId ? products[activeId] : undefined;

  if (!product) return null;

  return (
    <Paper
      elevation={8}
      sx={{
        position: 'fixed',
        left: 0,
        right: 0,
        // Sits just above the mobile bottom nav; hugs the bottom on desktop.
        bottom: { xs: 'calc(68px + env(safe-area-inset-bottom))', md: 0 },
        zIndex: 1100,
        borderTopLeftRadius: { xs: 16, md: 0 },
        borderTopRightRadius: { xs: 16, md: 0 },
        px: { xs: 2, md: 3 },
        py: 1.25,
      }}
    >
      <Box
        sx={{
          maxWidth: 'lg',
          mx: 'auto',
          display: 'flex',
          alignItems: 'center',
          gap: 2,
        }}
      >
        <Box
          component="img"
          src={product.image}
          alt=""
          aria-hidden="true"
          sx={{ width: 48, height: 48, borderRadius: 2, objectFit: 'cover', flexShrink: 0, display: { xs: 'none', sm: 'block' } }}
        />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="subtitle2" fontWeight={700} noWrap>
            {product.name}
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
            <Typography variant="body2" fontWeight={700} color="primary">
              {product.price}
            </Typography>
            {product.strikethrough && (
              <Typography variant="caption" color="text.secondary" sx={{ textDecoration: 'line-through' }}>
                {product.strikethrough}
              </Typography>
            )}
          </Box>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddShoppingCartIcon />}
          onClick={() => requestStickyAdd(product.id)}
          aria-label={`Tambah ${product.name} ke keranjang`}
          sx={{ flexShrink: 0, whiteSpace: 'nowrap' }}
        >
          Tambah
        </Button>
      </Box>
    </Paper>
  );
};

export default StickyCartBar;
