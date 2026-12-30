import React from 'react';
import { Box, Typography } from '@mui/material';

interface BrandLogoProps {
  /** Rendered height of the mark in px; width follows the source ratio. */
  size?: number;
  /** Wordmark size, matched to the header or the hero. */
  variant?: 'subtitle1' | 'h6' | 'h5';
  /** Set on dark backgrounds (footer): white text instead of theme primary. */
  onDark?: boolean;
  color?: string;
  /** Hide the wordmark; used where a surrounding heading already names the shop. */
  markOnly?: boolean;
}

/**
 * The shop's identity mark: the logo image plus the wordmark, used in the
 * header, the hero and the footer so the brand reads the same everywhere.
 */
const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 36,
  variant = 'h6',
  onDark = false,
  color,
  markOnly = false,
}) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
    <Box
      component="img"
      src="/icons/logo.png"
      alt={markOnly ? 'Dapoer Baba Abdullah' : ''}
      aria-hidden={markOnly ? undefined : true}
      sx={{ height: size, width: 'auto', display: 'block', flexShrink: 0 }}
    />
    {!markOnly && (
      <Typography
        variant={variant}
        fontWeight={700}
        sx={{
          color: color ?? (onDark ? '#FFFFFF' : 'primary.main'),
          letterSpacing: '-0.01em',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        Dapoer Baba Abdullah
      </Typography>
    )}
  </Box>
);

export default BrandLogo;
