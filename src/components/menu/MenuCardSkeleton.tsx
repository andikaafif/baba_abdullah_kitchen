import React from 'react';
import { Card, Skeleton, Box } from '@mui/material';

const MenuCardSkeleton: React.FC = () => (
  <Card
    sx={{
      minHeight: 440,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'flex-end',
      position: 'relative',
      overflow: 'hidden',
    }}
  >
    <Skeleton variant="rectangular" animation="wave" sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
    <Box
      sx={{
        position: 'relative',
        zIndex: 1,
        flexShrink: 0,
        m: 1,
        px: 1.75,
        py: 1.5,
        borderRadius: '12px',
        bgcolor: 'rgba(20,12,8,0.82)',
      }}
    >
      <Skeleton variant="text" sx={{ fontSize: '1.25rem', bgcolor: 'rgba(255,255,255,0.3)' }} animation="wave" />
      <Skeleton variant="text" height={42} sx={{ bgcolor: 'rgba(255,255,255,0.22)' }} animation="wave" />
      <Skeleton variant="rectangular" height={40} sx={{ borderRadius: 2, bgcolor: 'rgba(255,255,255,0.22)' }} animation="wave" />
      <Skeleton variant="text" width="45%" height={40} sx={{ fontSize: '1.25rem', bgcolor: 'rgba(255,255,255,0.3)' }} animation="wave" />
      <Skeleton variant="rectangular" height={34} sx={{ borderRadius: 2, bgcolor: 'rgba(255,255,255,0.16)' }} animation="wave" />
      <Skeleton variant="rectangular" height={40} sx={{ borderRadius: 2, mt: 0.5 }} animation="wave" />
    </Box>
  </Card>
);

export default MenuCardSkeleton;
