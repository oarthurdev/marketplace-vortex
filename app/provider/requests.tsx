import { Check, X } from 'lucide-react-native';
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Pressable,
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

export default function ProviderRequestsScreen() {
  const requestsQuery = trpc.requests.myRequests.useQuery();
  const updateStatusMutation = trpc.requests.updateStatus.useMutation();
  const utils = trpc.useUtils();

  const requests = requestsQuery.data || [];

  const handleUpdateStatus = async (
    id: string,
    status: 'accepted' | 'in_progress' | 'completed' | 'cancelled'
  ) => {
    try {
      await updateStatusMutation.mutateAsync({ id, status });
      utils.requests.myRequests.invalidate();
    } catch (error: any) {
      Alert.alert('Erro', error.message || 'Erro ao atualizar status');
    }
  };

  const handleAccept = (id: string) => {
    Alert.alert('Aceitar solicitação', 'Confirma que deseja aceitar esta solicitação?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Aceitar',
        onPress: () => handleUpdateStatus(id, 'accepted'),
      },
    ]);
  };

  const handleReject = (id: string) => {
    Alert.alert('Recusar solicitação', 'Confirma que deseja recusar esta solicitação?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Recusar',
        style: 'destructive',
        onPress: () => handleUpdateStatus(id, 'cancelled'),
      },
    ]);
  };

  const handleComplete = (id: string) => {
    Alert.alert('Concluir serviço', 'Marcar este serviço como concluído?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Concluir',
        onPress: () => handleUpdateStatus(id, 'completed'),
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Solicitações</Text>
        <Text style={styles.headerSubtitle}>
          {requests.length} {requests.length === 1 ? 'solicitação' : 'solicitações'}
        </Text>
      </View>

      {requestsQuery.isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#00C853" />
        </View>
      ) : requests.length === 0 ? (
        <View style={styles.centerContainer}>
          <Text style={styles.emptyText}>Nenhuma solicitação ainda</Text>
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

              <Text style={styles.clientName}>Cliente: {item.clientName}</Text>

              <View style={styles.priceRow}>
                <Text style={styles.priceLabel}>Valor:</Text>
                <Text style={styles.priceValue}>R$ {item.servicePrice}</Text>
              </View>

              {item.notes && (
                <View style={styles.notesContainer}>
                  <Text style={styles.notesLabel}>Observações:</Text>
                  <Text style={styles.notesText}>{item.notes}</Text>
                </View>
              )}

              {item.status === 'pending' && (
                <View style={styles.actionsRow}>
                  <Pressable
                    style={[styles.actionButton, styles.rejectButton]}
                    onPress={() => handleReject(item.id)}
                  >
                    <X size={20} color="#fff" />
                    <Text style={styles.actionButtonText}>Recusar</Text>
                  </Pressable>
                  <Pressable
                    style={[styles.actionButton, styles.acceptButton]}
                    onPress={() => handleAccept(item.id)}
                  >
                    <Check size={20} color="#fff" />
                    <Text style={styles.actionButtonText}>Aceitar</Text>
                  </Pressable>
                </View>
              )}

              {item.status === 'accepted' && (
                <Pressable
                  style={[styles.actionButton, styles.startButton]}
                  onPress={() => handleUpdateStatus(item.id, 'in_progress')}
                >
                  <Text style={styles.actionButtonText}>Iniciar Serviço</Text>
                </Pressable>
              )}

              {item.status === 'in_progress' && (
                <Pressable
                  style={[styles.actionButton, styles.completeButton]}
                  onPress={() => handleComplete(item.id)}
                >
                  <Text style={styles.actionButtonText}>Marcar como Concluído</Text>
                </Pressable>
              )}
            </View>
          )}
          keyExtractor={(item) => item.id}
        />
      )}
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
  clientName: {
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
    color: '#00C853',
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
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 10,
  },
  acceptButton: {
    backgroundColor: '#00C853',
  },
  rejectButton: {
    backgroundColor: '#FF3B30',
  },
  startButton: {
    backgroundColor: '#5856D6',
    marginTop: 8,
  },
  completeButton: {
    backgroundColor: '#00C853',
    marginTop: 8,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
  },
});
