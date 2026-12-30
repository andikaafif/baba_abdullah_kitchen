import React, { useEffect, useRef, useState } from 'react';
import {
  Card,
  CardMedia,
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
import { useUIStore } from '../../store/uiStore';
import { formatRupiah } from '../../utils/format';
import { flyToCart } from '../../utils/flyToCart';
import QuickViewDialog from './QuickViewDialog';
import { plateTokens, glassFieldSx } from './plateStyles';
import { useStickyCartStore, STICKY_ADD_EVENT, type StickyProduct } from '../../store/stickyCartStore';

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
  const highContrast = useUIStore((s) => s.highContrast);
  const registerSticky = useStickyCartStore((s) => s.register);
  const unregisterSticky = useStickyCartStore((s) => s.unregister);
  const setStickyActive = useStickyCartStore((s) => s.setActive);
  const cardRef = useRef<HTMLDivElement>(null);
  const [selectedVariant, setSelectedVariant] = useState<MenuVariant | undefined>(
    item.variants.find((v) => Math.floor((v.stock ?? 0) / Math.max(1, v.stockPerSale ?? 1)) > 0)
      ?? item.variants[0]
  );
  const [quantity, setQuantity] = useState(1);
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [quickViewOpen, setQuickViewOpen] = useState(false);

  // Stock is counted in pieces, but the customer orders in units (packs or
  // servings), so how many units are actually orderable is stock / per-sale.
  const perSale = Math.max(1, selectedVariant?.stockPerSale ?? 1);
  const availableUnits = Math.floor((selectedVariant?.stock ?? 0) / perSale);

  // A product saved without any variant would otherwise crash on render.
  const hasVariants = item.variants.length > 0 && !!selectedVariant;
  const isOutOfStock = !hasVariants || availableUnits <= 0;
  const isDisabled = isOutOfStock || !!storeClosed;
  const hasAnyPromo = item.variants.some((v) => !!v.promoName);

  // The info panel sits below the photo, not over it, so the image stays
  // unobstructed. It keeps the liquid-glass look with a fixed footprint:
  // the description is clamped and the stock line always reserves its row, so
  // a long description or a missing stock line cannot resize the panel.
  const { text: plateText, muted: plateMuted, line: plateLine, price: platePrice } =
    plateTokens(highContrast);

  const handleAddToCart = () => {
    if (!hasVariants) return;
    addItem(item, selectedVariant!, Math.min(quantity, availableUnits));
    // Launch from the card itself so the arc reads as "this dish -> cart".
    flyToCart(item.image, cardRef.current);
    setSnackbarOpen(true);
    setQuantity(1);
  };

  // Keep the sticky bar pointed at whichever addable card is on screen. Only
  // cards that can actually be added register, so the bar never offers a
  // product that is out of stock.
  useEffect(() => {
    const el = cardRef.current;
    if (!el || isDisabled) return;

    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) setStickyActive(item.id); }),
      { rootMargin: '-45% 0px -45% 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [item.id, isDisabled, setStickyActive]);

  // Publish the current selection so the bar shows this variant's price.
  useEffect(() => {
    if (isDisabled) {
      unregisterSticky(item.id);
      return;
    }
    const product: StickyProduct = {
      id: item.id,
      name: item.name,
      image: item.image,
      price: selectedVariant ? formatRupiah(selectedVariant.price) : '—',
      strikethrough:
        selectedVariant?.originalPrice != null && selectedVariant.originalPrice !== selectedVariant.price
          ? formatRupiah(selectedVariant.originalPrice)
          : undefined,
    };
    registerSticky(product);
  }, [item.id, item.name, item.image, selectedVariant, isDisabled, registerSticky, unregisterSticky]);

  // Unregister on unmount so a filtered-out card cannot leave a stale entry.
  useEffect(() => () => unregisterSticky(item.id), [item.id, unregisterSticky]);

  // The sticky bar asks this card to add its own current selection.
  useEffect(() => {
    const onRequest = (e: Event) => {
      if ((e as CustomEvent<{ id: string }>).detail?.id === item.id) handleAddToCart();
    };
    window.addEventListener(STICKY_ADD_EVENT, onRequest);
    return () => window.removeEventListener(STICKY_ADD_EVENT, onRequest);
  });

  return (
    <>
      <Card
        ref={cardRef}
        sx={{
          height: '100%',
          // The photo is absolutely positioned, so the card needs its own
          // height for the image to fill.
          minHeight: 440,
          display: 'flex',
          flexDirection: 'column',
          // Pushes the in-flow glass panel to the bottom, over the photo.
          justifyContent: 'flex-end',
          position: 'relative',
          overflow: 'hidden',
          '&:hover .menu-card-image': {
            transform: 'scale(1.06)',
          },
        }}
      >
        {/* The photo fills the whole card; the glass panel floats in front. */}
        <CardMedia
          component="img"
          image={item.image}
          alt={item.name}
          className="menu-card-image"
          sx={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transition: 'transform 0.5s cubic-bezier(.4,0,.2,1)',
          }}
          loading="lazy"
        />
        {/* Tapping the photo opens quick view. A real button (not a clickable
            card) so it stays keyboard reachable without swallowing the panel's
            own controls; the panel paints above it. */}
        <Box
          component="button"
          type="button"
          onClick={() => setQuickViewOpen(true)}
          aria-label={`Lihat detail ${item.name}`}
          sx={{
            position: 'absolute',
            inset: 0,
            zIndex: 1,
            m: 0,
            p: 0,
            border: 'none',
            background: 'transparent',
            cursor: 'pointer',
            WebkitTapHighlightColor: 'transparent',
            '&:focus-visible': {
              outline: '3px solid',
              outlineColor: 'primary.main',
              outlineOffset: -3,
            },
          }}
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
            zIndex: 1,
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

        {/* Glass panel. A fixed height keeps every card the same shape no matter
            how long the description is or whether the stock line shows. */}
        <Box
          sx={{
            position: 'relative',
            zIndex: 1,
            flexShrink: 0,
            display: 'flex',
            flexDirection: 'column',
            m: 1,
            mt: 0,
            px: 1.75,
            pt: 1.5,
            pb: 1.5,
            // A bare number would multiply by theme.shape.borderRadius (16).
            borderRadius: '12px',
            overflow: 'hidden',
            color: plateText,
            background: highContrast ? '#FFFFFF' : 'rgba(20,12,8,0.82)',
            backdropFilter: highContrast ? 'none' : 'blur(12px) saturate(1.6)',
            WebkitBackdropFilter: highContrast ? 'none' : 'blur(12px) saturate(1.6)',
            border: highContrast ? '2px solid #000000' : '1px solid rgba(255,255,255,0.22)',
            boxShadow: highContrast
              ? 'none'
              : 'inset 0 1px 0 rgba(255,255,255,0.28), 0 8px 24px rgba(0,0,0,0.35)',
          }}
        >
          <Typography
            variant="h6"
            fontWeight={700}
            sx={{
              lineHeight: 1.3,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {item.name}
          </Typography>
          {/* Fixed two-line slot. When a product has no description it shows how
              many variants exist, so the panel never reads as empty text. */}
          <Typography
            variant="body2"
            sx={{
              color: plateMuted,
              lineHeight: '21px',
              mt: 0.25,
              mb: 1.25,
              height: 42,
              overflow: 'hidden',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
            }}
          >
            {item.description ||
              (item.variants.length > 1
                ? `Tersedia ${item.variants.length} pilihan varian.`
                : 'Tersedia dalam satu pilihan.')}
          </Typography>

          <FormControl
            fullWidth
            size="small"
            disabled={!hasVariants}
            sx={glassFieldSx(highContrast)}
          >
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

          {/* Price sits beside the stepper and reads from the selected variant,
              so changing the variant moves the number in the same block. */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1.5,
              flexWrap: 'nowrap',
              height: 40,
              mt: 1.25,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, minWidth: 0, overflow: 'hidden' }}>
              <Typography
                variant="h6"
                fontWeight={700}
                sx={{ color: platePrice }}
              >
                {selectedVariant ? formatRupiah(selectedVariant.price) : '—'}
              </Typography>
              {selectedVariant?.originalPrice != null && selectedVariant.originalPrice !== selectedVariant.price && (
                <Typography
                  variant="body2"
                  sx={{ textDecoration: 'line-through', color: plateMuted }}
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
                borderColor: plateLine,
                borderRadius: 2,
                flexShrink: 0,
              }}
            >
              <IconButton
                size="small"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Kurangi jumlah"
                sx={{ color: plateText }}
              >
                <RemoveIcon fontSize="small" />
              </IconButton>
              <Typography fontWeight={600} minWidth={28} textAlign="center" sx={{ color: plateText }}>
                {quantity}
              </Typography>
              <IconButton
                size="small"
                onClick={() => setQuantity((q) => Math.min(availableUnits, q + 1))}
                disabled={quantity >= availableUnits}
                aria-label="Tambah jumlah"
                sx={{ color: plateText }}
              >
                <AddIcon fontSize="small" />
              </IconButton>
            </Box>
          </Box>

          {/* Reserved status block, always two caption lines tall. Content
              priority: no-variant warning, then out-of-stock detail (message +
              restock, or a plain notice), else the stock line. Reserving the
              space keeps every panel exactly the same height whatever it holds. */}
          <Box sx={{ height: 34, mt: 0.5, overflow: 'hidden' }}>
            {!hasVariants ? (
              <Typography variant="caption" color="error" display="block" noWrap>
                Produk ini belum punya varian.
              </Typography>
            ) : isOutOfStock ? (
              <>
                <Typography variant="caption" color="error" display="block" noWrap>
                  {selectedVariant?.oosMessage || 'Stok sedang habis.'}
                </Typography>
                {selectedVariant?.restockAt && (
                  <Typography variant="caption" sx={{ color: plateMuted }} display="block" noWrap>
                    Estimasi restock: {new Date(selectedVariant.restockAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
                  </Typography>
                )}
              </>
            ) : (
              <>
                <Typography variant="caption" sx={{ color: plateMuted }} display="block" noWrap>
                  Tersisa {availableUnits} {perSale > 1 ? 'porsi' : 'item'}
                  {perSale > 1 ? ` · ${selectedVariant?.stock} pcs` : ''}
                </Typography>
                {selectedVariant?.originalPrice != null &&
                  selectedVariant.originalPrice !== selectedVariant.price && (
                    <Typography variant="caption" sx={{ color: '#F6C453' }} display="block" noWrap>
                      Hemat {formatRupiah(selectedVariant.originalPrice - selectedVariant.price)}
                      {selectedVariant.promoName ? ` · ${selectedVariant.promoName}` : ''}
                    </Typography>
                  )}
              </>
            )}
          </Box>

          <Button
            variant="contained"
            fullWidth
            startIcon={<AddShoppingCartIcon />}
            onClick={handleAddToCart}
            disabled={isDisabled}
            aria-label={`Tambah ${item.name} ke keranjang`}
            sx={{
              mt: 0.5,
              backgroundColor: highContrast ? '#000000' : undefined,
              color: highContrast ? '#FFFFFF' : undefined,
              position: 'relative',
              overflow: 'hidden',
              isolation: 'isolate',
              // Icon and label ride above the sweep.
              '& > span': { position: 'relative', zIndex: 2 },
              // One moving highlight to give this action presence. It sits over
              // the fill but under the text, and it only runs while the button is
              // usable, so a disabled (out of stock) button stays still.
              '&::after': {
                content: '""',
                position: 'absolute',
                inset: 0,
                zIndex: 1,
                pointerEvents: 'none',
                // background: highContrast
                //   ? 'none'
                //   : 'linear-gradient(105deg, transparent 38%, rgba(255,255,255,0.32) 50%, transparent 62%)',
                backgroundSize: '220% 100%',
                backgroundRepeat: 'no-repeat',
                display: highContrast ? 'none' : 'block',
                // animation: 'shimmer 3s linear infinite',
              },
              '&:hover::after': { animationDuration: '1.4s' },
              '&.Mui-disabled::after': { display: 'none' },
              '@media (prefers-reduced-motion: reduce)': {
                '&::after': { display: 'none' },
              },
            }}
          >
            <Box component="span" sx={{ position: 'relative', zIndex: 2 }}>
              {storeClosed ? 'Toko Tutup' : isOutOfStock ? 'Stok Habis' : 'Tambah ke Keranjang'}
            </Box>
          </Button>
        </Box>
      </Card>

      <QuickViewDialog
        open={quickViewOpen}
        onClose={() => setQuickViewOpen(false)}
        item={item}
        categoryBg={categoryColor(item.category)}
        selectedVariant={selectedVariant}
        onSelectVariant={(v) => {
          setSelectedVariant(v);
          // A smaller stock level must not keep the previous quantity.
          const units = Math.floor((v.stock ?? 0) / Math.max(1, v.stockPerSale ?? 1));
          setQuantity((q) => Math.max(1, Math.min(q, units || 1)));
        }}
        quantity={quantity}
        onQuantityChange={setQuantity}
        availableUnits={availableUnits}
        perSale={perSale}
        hasVariants={hasVariants}
        isOutOfStock={isOutOfStock}
        isDisabled={isDisabled}
        storeClosed={storeClosed}
        onAddToCart={handleAddToCart}
      />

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
