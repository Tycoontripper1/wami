import Colors from '@/constants/Colors';
import React, { useState } from 'react';
import { RefreshControl, RefreshControlProps } from 'react-native';

/* Pull to refresh, the same everywhere: give it the screen's quiet load and it
   keeps its own spinner. The other props are passed on because Android wraps the
   list in this control and hands it the list to draw. */
export default function PullRefresh({ onRefresh, ...props }: Omit<RefreshControlProps, 'refreshing' | 'onRefresh'> & { onRefresh: () => unknown }) {
  const [refreshing, setRefreshing] = useState(false);
  return (
    <RefreshControl
      {...props}
      refreshing={refreshing}
      onRefresh={async () => {
        setRefreshing(true);
        try {
          await onRefresh();
        } finally {
          setRefreshing(false);
        }
      }}
      tintColor={Colors.light.primary}
      colors={[Colors.light.primary]}
    />
  );
}
