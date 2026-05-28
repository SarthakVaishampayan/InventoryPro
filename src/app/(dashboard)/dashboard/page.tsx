'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Package,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Building2,
  Loader2,
  RefreshCw,
  Tags,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { io, Socket } from 'socket.io-client';

const POLL_INTERVAL = 30000;
const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export default function DashboardPage() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [connected, setConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const fetchStats = useCallback(async (source?: 'manual' | 'auto' | 'socket') => {
    if (source === 'manual') setRefreshing(true);
    try {
      const response = await api.get('/dashboard/stats');
      setStats(response.data);
      setLastUpdated(new Date());
    } catch (error) {
      console.error('Failed to fetch dashboard stats:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchStats(); }, [fetchStats]);

  useEffect(() => {
    intervalRef.current = setInterval(() => fetchStats('auto'), POLL_INTERVAL);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [fetchStats]);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token) return;

    const socket = io(API_BASE, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      setConnected(true);
      const userStr = localStorage.getItem('user');
      if (userStr) {
        try {
          const user = JSON.parse(userStr);
          socket.emit('join-business', user.businessId);
        } catch {}
      }
    });

    socket.on('disconnect', () => setConnected(false));
    socket.on('connect_error', () => setConnected(false));
    socket.on('inventory:updated', () => fetchStats('socket'));
    socket.on('product:created', () => fetchStats('socket'));
    socket.on('product:updated', () => fetchStats('socket'));
    socket.on('company:created', () => fetchStats('socket'));
    socket.on('company:deleted', () => fetchStats('socket'));

    socketRef.current = socket;
    return () => { socket.disconnect(); };
  }, [fetchStats]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="text-center py-20">
        <h2 className="text-xl font-semibold">Welcome to Inventory Pro!</h2>
        <p className="text-muted-foreground mt-2">Start by adding some products to see your dashboard stats.</p>
        <Button className="mt-4" onClick={() => window.location.href = '/products'}>Add Products</Button>
      </div>
    );
  }

  const { overview, recentTransactions, stockByCompany, stockByCategory } = stats;

  const statCards = [
    {
      title: 'Total Products',
      value: overview.totalProducts,
      icon: Package,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
    },
    {
      title: 'Total Stock (Units)',
      value: overview.totalStock || 0,
      icon: Package,
      color: 'text-green-600',
      bgColor: 'bg-green-100',
    },
    {
      title: 'Low Stock Items',
      value: overview.lowStockCount,
      icon: AlertTriangle,
      color: 'text-orange-600',
      bgColor: 'bg-orange-100',
      href: '/products?status=low_stock',
    },
    {
      title: 'Out of Stock',
      value: overview.outOfStockCount,
      icon: AlertTriangle,
      color: 'text-red-600',
      bgColor: 'bg-red-100',
      href: '/products?status=out_of_stock',
    },
    {
      title: 'Companies',
      value: overview.totalCompanies,
      icon: Building2,
      color: 'text-cyan-600',
      bgColor: 'bg-cyan-100',
    },
    {
      title: 'Categories',
      value: overview.totalCategories || 0,
      icon: Tags,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100',
    },

  ];

  const recentItems = recentTransactions?.slice(0, 5) || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Overview of your inventory</p>
        </div>
        <div className="flex items-center gap-3">
          {lastUpdated && (
            <span className="text-xs text-muted-foreground flex items-center gap-1.5">
              <span className={`inline-block w-2 h-2 rounded-full ${connected ? 'bg-green-500' : 'bg-red-400'}`} />
              {connected ? 'Live' : 'Offline'}
              {' · '}
              {lastUpdated.toLocaleTimeString()}
            </span>
          )}
          <Button variant="outline" size="sm" onClick={() => fetchStats('manual')} disabled={refreshing} className="gap-2">
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
            Refresh
          </Button>
        </div>
      </div>

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => (
          <Card key={stat.title} className={`hover:shadow-md transition-shadow ${stat.href ? 'cursor-pointer' : ''}`} onClick={() => { if (stat.href) window.location.href = stat.href; }}>
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">{stat.title}</p>
                  <p className="text-2xl font-bold">{stat.value}</p>
                </div>
                <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                  <stat.icon size={24} className={stat.color} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Transactions */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Movements</CardTitle>
          </CardHeader>
          <CardContent>
            {recentItems.length > 0 ? (
              <div className="space-y-3">
                {recentItems.map((tx: any, i: number) => (
                  <div key={i} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${
                        tx.type === 'STOCK_IN' ? 'bg-green-100 text-green-600' :
                        tx.type === 'STOCK_OUT' ? 'bg-blue-100 text-blue-600' :
                        'bg-orange-100 text-orange-600'
                      }`}>
                        {tx.type === 'STOCK_IN' ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                      </div>
                      <div>
                        <p className="text-sm font-medium">{tx.product?.name || 'Unknown Product'}</p>
                        <p className="text-xs text-muted-foreground">
                          {tx.type === 'STOCK_IN' ? 'Stock In' : 'Stock Out'} — {tx.quantity} units
                        </p>
                      </div>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {new Date(tx.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-8">No recent transactions</p>
            )}
          </CardContent>
        </Card>

        {/* Stock by Company */}
        <Card>
          <CardHeader>
            <CardTitle>Stock by Company</CardTitle>
          </CardHeader>
          <CardContent>
            {stockByCompany?.length > 0 ? (
              <div className="space-y-3">
                {stockByCompany.map((item: any, i: number) => (
                  <div key={i} className="flex items-center justify-between py-2">
                    <span className="text-sm font-medium">{item.companyName}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-sm text-muted-foreground">{item.totalStock} units</span>
                      <Badge variant="secondary">{item.productCount} products</Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-8">No company data</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Stock by Category */}
      {stockByCategory?.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Stock by Category</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stockByCategory}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="name" className="text-xs" />
                  <YAxis className="text-xs" />
                  <Tooltip formatter={(value) => `${value} units`} />
                  <Bar dataKey="totalStock" fill="#6366f1" radius={[4, 4, 0, 0]} name="Stock" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
