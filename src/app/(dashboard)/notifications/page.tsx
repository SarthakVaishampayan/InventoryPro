'use client';

import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Bell, CheckCheck, Loader2, AlertTriangle, Info, UserPlus, Package } from 'lucide-react';
import toast from 'react-hot-toast';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const res = await api.get('/notifications', { limit: 50 });
      setNotifications(res.data);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetchNotifications(); }, []);

  const markAsRead = async (id: string) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications(notifications.map((n) => n._id === id ? { ...n, read: true } : n));
    } catch {}
  };

  const markAllAsRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications(notifications.map((n) => ({ ...n, read: true })));
      toast.success('All marked as read');
    } catch {}
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'LOW_STOCK': return <AlertTriangle size={20} className="text-orange-500" />;
      case 'OUT_OF_STOCK': return <AlertTriangle size={20} className="text-red-500" />;
      case 'EMPLOYEE_ADDED': return <UserPlus size={20} className="text-blue-500" />;
      case 'INVENTORY_ADJUSTED': return <Package size={20} className="text-purple-500" />;

      default: return <Info size={20} className="text-gray-500" />;
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold">Notifications</h1><p className="text-muted-foreground">Stay updated with inventory alerts</p></div>
        {unreadCount > 0 && (
          <Button variant="outline" onClick={markAllAsRead}><CheckCheck size={18} className="mr-2" /> Mark All Read</Button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="animate-spin h-8 w-8" /></div>
      ) : notifications.length === 0 ? (
        <Card><CardContent className="text-center py-12"><Bell size={48} className="mx-auto text-muted-foreground mb-4" /><p className="text-lg font-medium">No notifications</p></CardContent></Card>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => (
            <Card key={n._id} className={`transition-colors ${!n.read ? 'border-primary/50 bg-primary/5' : ''}`} onClick={() => !n.read && markAsRead(n._id)}>
              <CardContent className="p-4 flex items-start gap-4 cursor-pointer">
                <div className="mt-1">{getIcon(n.type)}</div>
                <div className="flex-1">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className={`font-medium ${!n.read ? 'text-foreground' : 'text-muted-foreground'}`}>{n.title}</p>
                      <p className="text-sm text-muted-foreground mt-0.5">{n.message}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {!n.read && <span className="w-2 h-2 rounded-full bg-primary" />}
                      <span className="text-xs text-muted-foreground">{new Date(n.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
