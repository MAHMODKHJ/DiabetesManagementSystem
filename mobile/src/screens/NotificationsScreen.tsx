import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, RefreshControl,
  TouchableOpacity, ActivityIndicator, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import notificationService from '../services/notificationService';
import { Notification } from '../types';

const TYPE_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  glucose: 'water-outline',
  medication: 'medical-outline',
  meal: 'restaurant-outline',
  activity: 'bicycle-outline',
  system: 'information-circle-outline',
};
const TYPE_COLORS: Record<string, string> = {
  glucose: '#3b82f6', medication: '#8b5cf6', meal: '#f59e0b', activity: '#22c55e', system: '#6b7280',
};

export default function NotificationsScreen() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await notificationService.getNotifications({ limit: 50 } as any);
      if (res.data) setNotifications(res.data);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  const onRefresh = () => { setRefreshing(true); load(); };

  const handleMarkRead = async (id: string) => {
    await notificationService.markRead(id);
    setNotifications((prev) => prev.map((n) => n._id === id ? { ...n, isRead: true } : n));
  };

  const handleMarkAllRead = async () => {
    await notificationService.markAllRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const handleDelete = (id: string) => {
    Alert.alert('Delete', 'Remove this notification?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        await notificationService.deleteNotification(id);
        setNotifications((prev) => prev.filter((n) => n._id !== id));
      }},
    ]);
  };

  const unread = notifications.filter((n) => !n.isRead).length;

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#3b82f6" /></View>;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Notifications</Text>
          {unread > 0 && <Text style={styles.unreadCount}>{unread} unread</Text>}
        </View>
        {unread > 0 && (
          <TouchableOpacity style={styles.markAllBtn} onPress={handleMarkAllRead}>
            <Text style={styles.markAllText}>Mark all read</Text>
          </TouchableOpacity>
        )}
      </View>

      {notifications.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="notifications-off-outline" size={48} color="#d1d5db" />
          <Text style={styles.emptyText}>No notifications</Text>
        </View>
      ) : (
        notifications.map((n) => {
          const color = TYPE_COLORS[n.type] || TYPE_COLORS.system;
          const icon = TYPE_ICONS[n.type] || TYPE_ICONS.system;
          return (
            <TouchableOpacity
              key={n._id}
              style={[styles.card, !n.isRead && styles.cardUnread]}
              onPress={() => !n.isRead && handleMarkRead(n._id)}
              activeOpacity={0.8}
            >
              <View style={[styles.iconBox, { backgroundColor: color + '20' }]}>
                <Ionicons name={icon} size={20} color={color} />
              </View>
              <View style={styles.notifBody}>
                <Text style={[styles.notifTitle, !n.isRead && styles.notifTitleBold]}>{n.title}</Text>
                <Text style={styles.notifMsg}>{n.message}</Text>
                <Text style={styles.notifTime}>{format(new Date(n.createdAt), 'MMM d, h:mm a')}</Text>
              </View>
              <View style={styles.cardRight}>
                {!n.isRead && <View style={styles.unreadDot} />}
                <TouchableOpacity onPress={() => handleDelete(n._id)} style={{ marginTop: 8 }}>
                  <Ionicons name="trash-outline" size={16} color="#d1d5db" />
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  content: { padding: 20, paddingBottom: 40 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 },
  title: { fontSize: 24, fontWeight: '700', color: '#111827' },
  unreadCount: { fontSize: 13, color: '#3b82f6', marginTop: 2 },
  markAllBtn: { backgroundColor: '#eff6ff', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20 },
  markAllText: { fontSize: 13, color: '#3b82f6', fontWeight: '600' },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 14, marginBottom: 10, flexDirection: 'row', shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6, elevation: 2 },
  cardUnread: { borderLeftWidth: 3, borderLeftColor: '#3b82f6' },
  iconBox: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  notifBody: { flex: 1 },
  notifTitle: { fontSize: 14, color: '#374151' },
  notifTitleBold: { fontWeight: '700', color: '#111827' },
  notifMsg: { fontSize: 13, color: '#6b7280', marginTop: 3, lineHeight: 18 },
  notifTime: { fontSize: 11, color: '#9ca3af', marginTop: 5 },
  cardRight: { alignItems: 'center', marginLeft: 8 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#3b82f6' },
  empty: { alignItems: 'center', paddingVertical: 60 },
  emptyText: { fontSize: 18, fontWeight: '600', color: '#374151', marginTop: 12 },
});
