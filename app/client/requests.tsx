import { Clock, Star } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Pressable,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { trpc } from '@/lib/trpc';

const STATUS_COLORS: Record<string, string> = {
  pending: '#FF9500',
  accepted: '#0066FF',
  in_progress: '#5856D6',
  completed: '#00C853',
  cancelled: '#FF3B30',
};

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pendente',
  accepted: 'Aceito',
  in_progress: 'Em Andamento',
  completed: 'Concluído',
  cancelled: 'Cancelado',
};

export default function ClientRequestsScreen() {
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');

  const requestsQuery = trpc.requests.myRequests.useQuery();
  const createReviewMutation = trpc.reviews.create.useMutation();
  const utils = trpc.useUtils();

  const requests = requestsQuery.data || [];

  const handleOpenReview = (request: any) => {
    setSelectedRequest(request);
    setRating(0);
    setComment('');
    setReviewModalOpen(true);
  };

  const handleSubmitReview = async () => {
    if (rating === 0) {
      Alert.alert('Erro', 'Por favor, selecione uma avaliação');
      return;
    }

    try {
      await createReviewMutation.mutateAsync({
        providerId: selectedRequest.providerId,
        serviceRequestId: selectedRequest.id,
        rating,
        comment: comment || undefined,
      });

      Alert.alert('Sucesso', 'Avaliação enviada com sucesso!');
      setReviewModalOpen(false);
      utils.requests.myRequests.invalidate();
    } catch (error: any) {
      Alert.alert('Erro', error.message || 'Erro ao enviar avaliação');
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Minhas Solicitações</Text>
        <Text style={styles.headerSubtitle}>
          {requests.length} {requests.length === 1 ? 'solicitação' : 'solicitações'}
        </Text>
      </View>

      {requestsQuery.isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#0066FF" />
        </View>
      ) : requests.length === 0 ? (
        <View style={styles.centerContainer}>
          <Clock size={48} color="#ccc" />
          <Text style={styles.emptyText}>Nenhuma solicitação ainda</Text>
          <Text style={styles.emptySubtext}>
            Encontre serviços e faça sua primeira solicitação
          </Text>
        </View>
      ) : (
        <FlatList
          data={requests}
          contentContainerStyle={styles.listContainer}
          renderItem={({ item }) => (
            <View style={styles.requestCard}>
              <View style={styles.requestHeader}>
                <Text style={styles.serviceTitle}>{item.serviceTitle}</Text>
                <View
                  style={[
                    styles.statusBadge,
                    { backgroundColor: STATUS_COLORS[item.status] },
                  ]}
                >
                  <Text style={styles.statusText}>{STATUS_LABELS[item.status]}</Text>
                </View>
              </View>

              <Text style={styles.providerName}>Prestador: {item.providerName}</Text>

              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>Valor:</Text>
                <Text style={styles.priceValue}>R$ {item.servicePrice}</Text>
              </View>

              {item.notes && (
                <View style={styles.notesContainer}>
                  <Text style={styles.notesLabel}>Suas observações:</Text>
                  <Text style={styles.notesText}>{item.notes}</Text>
                </View>
              )}

              <Text style={styles.dateText}>
                Solicitado em{' '}
                {new Date(item.createdAt).toLocaleDateString('pt-BR', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })}
              </Text>

              {item.status === 'completed' && (
                <Pressable
                  style={styles.reviewButton}
                  onPress={() => handleOpenReview(item)}
                >
                  <Star size={18} color="#FFB800" />
                  <Text style={styles.reviewButtonText}>Avaliar Serviço</Text>
                </Pressable>
              )}
            </View>
          )}
          keyExtractor={(item) => item.id}
        />
      )}

      <Modal visible={reviewModalOpen} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Avaliar Serviço</Text>
              <Pressable onPress={() => setReviewModalOpen(false)}>
                <Text style={styles.cancelText}>Cancelar</Text>
              </Pressable>
            </View>

            <View style={styles.modalBody}>
              <Text style={styles.ratingLabel}>Como foi o serviço?</Text>
              <View style={styles.starsContainer}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Pressable key={star} onPress={() => setRating(star)}>
                    <Star
                      size={40}
                      color={star <= rating ? '#FFB800' : '#E0E0E0'}
                      fill={star <= rating ? '#FFB800' : 'transparent'}
                    />
                  </Pressable>
                ))}
              </View>

              <Text style={styles.commentLabel}>Comentário (opcional)</Text>
              <TextInput
                style={styles.commentInput}
                placeholder="Compartilhe sua experiência..."
                placeholderTextColor="#999"
                value={comment}
                onChangeText={setComment}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />

              <Pressable
                style={styles.submitButton}
                onPress={handleSubmitReview}
                disabled={createReviewMutation.isPending}
              >
                {createReviewMutation.isPending ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.submitButtonText}>Enviar Avaliação</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 20,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 15,
    color: '#666',
  },
  listContainer: {
    paddingHorizontal: 24,
    paddingBottom: 24,
    gap: 16,
  },
  requestCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  requestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  serviceTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#fff',
  },
  providerName: {
    fontSize: 15,
    color: '#666',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  priceLabel: {
    fontSize: 15,
    color: '#666',
  },
  priceValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0066FF',
  },
  notesContainer: {
    backgroundColor: '#F8F9FA',
    padding: 12,
    borderRadius: 8,
    gap: 4,
  },
  notesLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#666',
  },
  notesText: {
    fontSize: 14,
    color: '#1a1a1a',
    lineHeight: 20,
  },
  dateText: {
    fontSize: 13,
    color: '#999',
    marginTop: 4,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 48,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
  },
  emptySubtext: {
    fontSize: 15,
    color: '#999',
    textAlign: 'center',
  },
  reviewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFF8E1',
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 8,
  },
  reviewButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFB800',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  cancelText: {
    fontSize: 16,
    color: '#666',
  },
  modalBody: {
    paddingHorizontal: 24,
    paddingVertical: 24,
    gap: 20,
  },
  ratingLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a1a',
    textAlign: 'center',
  },
  starsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
  },
  commentLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  commentInput: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    minHeight: 100,
  },
  submitButton: {
    backgroundColor: '#0066FF',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
  },
});
