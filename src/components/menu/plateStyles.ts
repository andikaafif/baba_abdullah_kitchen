import type { SxProps, Theme } from '@mui/material/styles';

/**
 * Glass-panel tokens shared by the product card and its quick view, so the two
 * cannot drift apart. The panel keeps a dark tint in every theme because it
 * usually sits over a photo; high-contrast mode swaps to a flat white plate.
 */
export function plateTokens(highContrast: boolean) {
  return {
    text: highContrast ? '#000000' : '#FFFFFF',
    muted: highContrast ? '#1A1A1A' : 'rgba(255,255,255,0.84)',
    line: highContrast ? '#000000' : 'rgba(255,255,255,0.38)',
    price: highContrast ? '#000000' : '#F6C453',
  };
}

/** The frosted surface itself. Layout (padding, margin, height) stays with the caller. */
export function glassSurfaceSx(highContrast: boolean): SxProps<Theme> {
  return {
    // Literal px: a bare number would multiply by theme.shape.borderRadius (16).
    borderRadius: '12px',
    color: plateTokens(highContrast).text,
    background: highContrast ? '#FFFFFF' : 'rgba(20,12,8,0.82)',
    backdropFilter: highContrast ? 'none' : 'blur(12px) saturate(1.6)',
    WebkitBackdropFilter: highContrast ? 'none' : 'blur(12px) saturate(1.6)',
    border: highContrast ? '2px solid #000000' : '1px solid rgba(255,255,255,0.22)',
    boxShadow: highContrast
      ? 'none'
      : 'inset 0 1px 0 rgba(255,255,255,0.28), 0 8px 24px rgba(0,0,0,0.35)',
  };
}

/** Field styling that keeps a MUI form control readable on the dark glass. */
export function glassFieldSx(highContrast: boolean): SxProps<Theme> {
  const t = plateTokens(highContrast);
  return {
    '& .MuiInputLabel-root': { color: t.muted },
    '& .MuiInputLabel-root.Mui-focused': { color: t.text },
    '& .MuiInputLabel-root.Mui-disabled': { color: t.muted, opacity: 1 },
    '& .MuiOutlinedInput-root': {
      color: t.text,
      WebkitTextFillColor: t.text,
      background: highContrast ? 'transparent' : 'rgba(255,255,255,0.14)',
      '& fieldset': { borderColor: t.line },
      '&:hover fieldset': { borderColor: t.text },
      '&.Mui-focused fieldset': { borderColor: t.text, borderWidth: 2 },
    },
    '& .MuiOutlinedInput-root.Mui-disabled': {
      WebkitTextFillColor: t.muted,
      '& fieldset': { borderColor: t.line },
    },
    '& .MuiSelect-icon': { color: t.text },
    '& .MuiSelect-icon.Mui-disabled': { color: t.muted },
  };
}
