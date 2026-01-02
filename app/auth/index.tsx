import { useRouter } from 'expo-router';
import { User, Briefcase } from 'lucide-react-native';
import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/lib/auth-context';

export default function AuthTypeScreen() {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && user) {
      if (user.role === 'provider') {
        router.replace('/provider');
      } else {
        router.replace('/client');
      }
    }
  }, [user, isLoading, router]);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.loading}>Carregando...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Bem-vindo ao</Text>
        <Text style={styles.subtitle}>ServiceMarket</Text>
        <Text style={styles.description}>
          Conectando clientes e prestadores de serviços
        </Text>

        <View style={styles.cards}>
          <Pressable
            style={({ pressed }) => [
              styles.card,
              styles.clientCard,
              pressed && styles.cardPressed,
            ]}
            onPress={() => router.push('/auth/login?type=client')}
          >
            <View style={[styles.iconCircle, styles.clientIconCircle]}>
              <User size={32} color="#fff" strokeWidth={2} />
            </View>
            <Text style={styles.cardTitle}>Sou Cliente</Text>
            <Text style={styles.cardDescription}>
              Encontre profissionais qualificados para seus serviços
            </Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.card,
              styles.providerCard,
              pressed && styles.cardPressed,
            ]}
            onPress={() => router.push('/auth/login?type=provider')}
          >
            <View style={[styles.iconCircle, styles.providerIconCircle]}>
              <Briefcase size={32} color="#fff" strokeWidth={2} />
            </View>
            <Text style={styles.cardTitle}>Sou Prestador</Text>
            <Text style={styles.cardDescription}>
              Divulgue seus serviços e receba solicitações
            </Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '600',
    textAlign: 'center',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 38,
    fontWeight: '800',
    textAlign: 'center',
    color: '#0066FF',
    marginBottom: 12,
  },
  description: {
    fontSize: 16,
    textAlign: 'center',
    color: '#666',
    marginBottom: 48,
  },
  cards: {
    gap: 20,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  clientCard: {
    borderWidth: 2,
    borderColor: '#0066FF',
  },
  providerCard: {
    borderWidth: 2,
    borderColor: '#00C853',
  },
  cardPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  clientIconCircle: {
    backgroundColor: '#0066FF',
  },
  providerIconCircle: {
    backgroundColor: '#00C853',
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 8,
  },
  cardDescription: {
    fontSize: 15,
    textAlign: 'center',
    color: '#666',
    lineHeight: 22,
  },
  loading: {
    fontSize: 18,
    textAlign: 'center',
    color: '#666',
  },
});
