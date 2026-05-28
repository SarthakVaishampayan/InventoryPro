'use client';

import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { TrendingUp, TrendingDown, Loader2, Search, Filter, RefreshCw, Package, ChevronRight, ChevronDown, Clock } from 'lucide-react';
import toast from 'react-hot-toast';

export default function InventoryPage() {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [stats, setStats] = useState({ stockIn: 0, stockOut: 0, totalTransactions: 0 });

  useEffect(() => {
    fetchTransactions();
    fetchStats();
  }, [page]);

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const params: any = { page, limit: 30, sort: '-createdAt' };
      if (typeFilter !== 'all') params.type = typeFilter;
      if (search) params.search = search;

      const res = await api.get('/inventory/transactions', params);
      const data = res.data || res;
      setTransactions(Array.isArray(data) ? data : data.transactions || []);
      if (data.pagination) {
        setTotalPages(data.pagination.totalPages || data.pagination.pages || 1);
      }
    } catch {} finally { setLoading(false); }
  };

  const fetchStats = async () => {
    try {
      const res = await api.get('/reports/summary', { groupBy: 'product', limit: 1 });
      if (res.data?.summary) {
        setStats({
          stockIn: res.data.summary.totalStockIn || 0,
          stockOut: res.data.summary.totalStockOut || 0,
          totalTransactions: res.data.summary.totalTransactions || 0,
        });
      }
    } catch {}
  };

  const handleSearch = () => {
    setPage(1);
    fetchTransactions();
  };

  const toggleExpand = (id: string) => {
    setExpandedRows(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const typeColors: Record<string, string> = {
    STOCK_IN: 'bg-green-100 text-green-700',
    STOCK_OUT: 'bg-blue-100 text-blue-700',
    ADJUSTMENT: 'bg-orange-100 text-orange-700',
    DAMAGED: 'bg-red-100 text-red-700',
    RETURN: 'bg-purple-100 text-purple-700',
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Transaction History</h1>
          <p className="text-muted-foreground">Track all stock movements across your inventory</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => { setPage(1); fetchTransactions(); fetchStats(); }} className="gap-2">
          <RefreshCw size={14} /> Refresh
        </Button>
      </div>

      {/* Quick Stats */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-green-100 text-green-600">
              <TrendingUp size={20} />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total Stock In</p>
              <p className="text-xl font-bold">{stats.stockIn.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-100 text-blue-600">
              <TrendingDown size={20} />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total Stock Out</p>
              <p className="text-xl font-bold">{stats.stockOut.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <Package size={20} />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total Transactions</p>
              <p className="text-xl font-bold">{stats.totalTransactions.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-3 items-end">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
                <Input
                  placeholder="Search by product name or SKU..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  className="pl-9"
                />
              </div>
            </div>
            <div className="w-40">
              <Select value={typeFilter} onValueChange={(v) => { setTypeFilter(v || 'all'); setPage(1); }}>
                <SelectTrigger>
                  <Filter size={14} className="mr-2" />
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="STOCK_IN">Stock In</SelectItem>
                  <SelectItem value="STOCK_OUT">Stock Out</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button size="sm" onClick={handleSearch}>Search</Button>
          </div>
        </CardContent>
      </Card>

      {/* Transactions Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex justify-center py-16"><Loader2 className="animate-spin h-8 w-8" /></div>
          ) : transactions.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              <Package size={40} className="mx-auto mb-2 opacity-40" />
              <p>No transactions found</p>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-8"></TableHead>
                    <TableHead>Date & Time</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Items</TableHead>
                    <TableHead>Quantity</TableHead>
                    <TableHead>Reference</TableHead>
                    <TableHead>Remarks</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.map((tx: any) => {
                    const isBatch = tx.items && tx.items.length > 0;
                    const isExpanded = expandedRows.has(tx._id);
                    return (
                      <>
                        <TableRow key={tx._id} className="cursor-pointer hover:bg-muted/50" onClick={() => isBatch && toggleExpand(tx._id)}>
                          <TableCell>
                            {isBatch ? (
                              <Button variant="ghost" size="icon" className="h-6 w-6">
                                {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                              </Button>
                            ) : null}
                          </TableCell>
                          <TableCell className="text-sm whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              <Clock size={12} className="text-muted-foreground shrink-0" />
                              {new Date(tx.createdAt).toLocaleDateString('en-GB', {
                                day: '2-digit', month: 'short', year: 'numeric',
                                hour: '2-digit', minute: '2-digit',
                              })}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge className={typeColors[tx.type] || ''}>
                              {tx.type === 'STOCK_IN' ? 'Stock In' : tx.type === 'STOCK_OUT' ? 'Stock Out' : tx.type}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {isBatch ? (
                              <span className="text-sm font-medium">{tx.items.length} items</span>
                            ) : (
                              <span className="text-sm font-medium">{tx.product?.name || tx.productName || 'Unknown'}</span>
                            )}
                          </TableCell>
                          <TableCell className="font-bold">{tx.quantity ?? '-'}</TableCell>
                          <TableCell className="text-xs text-muted-foreground">{tx.reference || tx.invoiceNumber || '-'}</TableCell>
                          <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">{tx.remarks || tx.supplier || '-'}</TableCell>
                        </TableRow>
                        {isBatch && isExpanded && (
                          <TableRow key={`${tx._id}-details`}>
                            <TableCell colSpan={7} className="p-0">
                              <div className="bg-muted/20 px-8 py-3">
                                <Table>
                                  <TableHeader>
                                    <TableRow>
                                      <TableHead className="text-xs">Product</TableHead>
                                      <TableHead className="text-xs">SKU</TableHead>
                                      <TableHead className="text-xs text-right">Before</TableHead>
                                      <TableHead className="text-xs text-right">Qty</TableHead>
                                      <TableHead className="text-xs text-right">After</TableHead>
                                      <TableHead className="text-xs">{tx.supplier ? 'Supplier' : tx.customerName ? 'Customer' : ''}</TableHead>
                                    </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                    {tx.items.map((item: any, idx: number) => (
                                      <TableRow key={idx}>
                                        <TableCell className="text-sm font-medium">{item.productName || 'Unknown'}</TableCell>
                                        <TableCell className="font-mono text-xs text-muted-foreground">{item.sku || '-'}</TableCell>
                                        <TableCell className="text-sm text-right text-muted-foreground">{item.beforeQuantity}</TableCell>
                                        <TableCell className="text-sm text-right font-bold">{item.afterQuantity - item.beforeQuantity > 0 ? `+${item.afterQuantity - item.beforeQuantity}` : item.afterQuantity - item.beforeQuantity}</TableCell>
                                        <TableCell className="text-sm text-right font-medium">{item.afterQuantity}</TableCell>
                                        <TableCell className="text-sm text-muted-foreground">{tx.supplier || tx.customerName || '-'}</TableCell>
                                      </TableRow>
                                    ))}
                                  </TableBody>
                                </Table>
                                {tx.remarks && (
                                  <p className="text-xs text-muted-foreground mt-2 px-1">{tx.remarks}</p>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        )}
                      </>
                    );
                  })}
                </TableBody>
              </Table>
              {totalPages > 1 && (
                <div className="flex items-center justify-between p-4 border-t">
                  <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
                    Previous
                  </Button>
                  <span className="text-sm text-muted-foreground">Page {page} of {totalPages}</span>
                  <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
