import { useRouter, Stack, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Calendar, MessageSquare, Star, User } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { trpc } from '@/lib/trpc';

export default function ServiceDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const [notes, setNotes] = useState('');

  const serviceQuery = trpc.services.list.useQuery({});
  const createRequestMutation = trpc.requests.create.useMutation();

  const service = serviceQuery.data?.find((s) => s.id === params.id);
  
  const reviewsQuery = trpc.reviews.getByProvider.useQuery(
    { providerId: service?.providerId || '' },
    { enabled: !!service?.providerId }
  );

  const renderStars = (rating: number) => {
    return (
      <View style={styles.starsRow}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            size={16}
            color={star <= rating ? '#FFB800' : '#E0E0E0'}
            fill={star <= rating ? '#FFB800' : 'transparent'}
          />
        ))}
      </View>
    );
  };

  const handleRequest = async () => {
    if (!service) return;

    try {
      await createRequestMutation.mutateAsync({
        serviceId: service.id,
        notes: notes || undefined,
      });

      Alert.alert('Sucesso', 'Solicitação enviada com sucesso!', [
        {
          text: 'OK',
          onPress: () => router.push('/client/requests'),
        },
      ]);
    } catch (error: any) {
      Alert.alert('Erro', error.message || 'Erro ao enviar solicitação');
    }
  };

  if (!service) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" color="#0066FF" />
      </SafeAreaView>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          headerTitle: '',
          headerTransparent: true,
          headerLeft: () => (
            <Pressable
              style={styles.backButton}
              onPress={() => router.back()}
            >
              <ArrowLeft size={24} color="#1a1a1a" />
            </Pressable>
          ),
        }}
      />
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.hero}>
            <View style={styles.categoryTag}>
              <Text style={styles.categoryTagText}>{service.category}</Text>
            </View>
            <Text style={styles.title}>{service.title}</Text>
            <Text style={styles.provider}>por {service.providerName}</Text>
          </View>

          <View style={styles.priceCard}>
            <View>
              <Text style={styles.priceLabel}>Preço</Text>
              <Text style={styles.price}>R$ {service.price}</Text>
            </View>
            {service.duration && (
              <View style={styles.durationContainer}>
                <Calendar size={20} color="#666" />
                <Text style={styles.duration}>{service.duration}</Text>
              </View>
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Descrição</Text>
            <Text style={styles.description}>{service.description}</Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Sobre o prestador</Text>
            <View style={styles.providerCard}>
              <View style={styles.providerInfo}>
                <View style={styles.avatarCircle}>
                  <User size={24} color="#0066FF" />
                </View>
                <View style={styles.providerDetails}>
                  <Text style={styles.providerNameLarge}>{service.providerName}</Text>
                  {reviewsQuery.data && reviewsQuery.data.totalReviews > 0 && (
                    <View style={styles.ratingRow}>
                      <Star size={16} color="#FFB800" fill="#FFB800" />
                      <Text style={styles.ratingText}>
                        {reviewsQuery.data.avgRating.toFixed(1)} ({reviewsQuery.data.totalReviews}{' '}
                        {reviewsQuery.data.totalReviews === 1 ? 'avaliação' : 'avaliações'})
                      </Text>
                    </View>
                  )}
                </View>
              </View>
              <Text style={styles.providerDescription}>
                {service.providerDescription || 'Profissional qualificado e experiente.'}
              </Text>
            </View>
          </View>

          {reviewsQuery.data && reviewsQuery.data.reviews.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Avaliações</Text>
              {reviewsQuery.data.reviews.slice(0, 3).map((review) => (
                <View key={review.id} style={styles.reviewCard}>
                  <View style={styles.reviewHeader}>
                    <Text style={styles.reviewerName}>{review.clientName}</Text>
                    {renderStars(review.rating)}
                  </View>
                  {review.comment && (
                    <Text style={styles.reviewComment}>{review.comment}</Text>
                  )}
                  <Text style={styles.reviewDate}>
                    {new Date(review.createdAt).toLocaleDateString('pt-BR')}
                  </Text>
                </View>
              ))}
              {reviewsQuery.data.totalReviews > 3 && (
                <Text style={styles.moreReviews}>
                  + {reviewsQuery.data.totalReviews - 3} mais{' '}
                  {reviewsQuery.data.totalReviews - 3 === 1 ? 'avaliação' : 'avaliações'}
                </Text>
              )}
            </View>
          )}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Observações (opcional)</Text>
            <View style={styles.notesInputContainer}>
              <MessageSquare size={20} color="#999" />
              <TextInput
                style={styles.notesInput}
                placeholder="Adicione detalhes sobre sua necessidade..."
                placeholderTextColor="#999"
                value={notes}
                onChangeText={setNotes}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
            </View>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <Pressable
            style={styles.requestButton}
            onPress={handleRequest}
            disabled={createRequestMutation.isPending}
          >
            {createRequestMutation.isPending ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.requestButtonText}>Solicitar Serviço</Text>
            )}
          </Pressable>
        </View>
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  scrollContent: {
    paddingTop: 100,
    paddingBottom: 100,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  hero: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  categoryTag: {
    alignSelf: 'flex-start',
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginBottom: 16,
  },
  categoryTagText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0066FF',
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#1a1a1a',
    marginBottom: 8,
  },
  provider: {
    fontSize: 16,
    color: '#666',
  },
  priceCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    marginHorizontal: 24,
    padding: 20,
    borderRadius: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  priceLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  price: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0066FF',
  },
  durationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F8F9FA',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  duration: {
    fontSize: 15,
    fontWeight: '600',
    color: '#666',
  },
  section: {
    paddingHorizontal: 24,
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 12,
  },
  description: {
    fontSize: 16,
    color: '#666',
    lineHeight: 24,
  },
  providerCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    gap: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  providerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#E3F2FD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  providerDetails: {
    flex: 1,
    gap: 4,
  },
  providerNameLarge: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ratingText: {
    fontSize: 14,
    color: '#666',
  },
  providerDescription: {
    fontSize: 15,
    color: '#666',
    lineHeight: 22,
  },
  reviewCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reviewerName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  starsRow: {
    flexDirection: 'row',
    gap: 2,
  },
  reviewComment: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  reviewDate: {
    fontSize: 12,
    color: '#999',
  },
  moreReviews: {
    fontSize: 14,
    color: '#0066FF',
    fontWeight: '600',
    textAlign: 'center',
  },
  notesInputContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  notesInput: {
    flex: 1,
    fontSize: 15,
    color: '#1a1a1a',
    minHeight: 60,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  requestButton: {
    backgroundColor: '#0066FF',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  requestButtonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
  },
});
