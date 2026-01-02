import { Redirect } from 'expo-router';
import React from 'react';

import { useAuth } from '@/lib/auth-context';

export default function Index() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return null;
  }

  if (!user) {
    return <Redirect href="/auth" />;
  }

  if (user.role === 'provider') {
    return <Redirect href="/provider" />;
  }

  return <Redirect href="/client" />;
}
