'use client';

import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { ScrollText, Search, Loader2, ShieldCheck, ChevronRight, ChevronDown } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ action: '', targetType: '', search: '' });
  const [availableActions, setAvailableActions] = useState<string[]>([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 0 });
  const [chainStatus, setChainStatus] = useState<any>(null);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const fetchLogs = async (page = 1) => {
    setLoading(true);
    try {
      const res = await api.get('/audit', { page, limit: 30, ...filters });
      setLogs(res.data);
      setAvailableActions(res.filters?.actions || []);
      setPagination(res.pagination);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetchLogs(); }, []);

  const verifyChain = async () => {
    try {
      const res = await api.get('/audit/verify-chain');
      setChainStatus(res.data);
      toast.success(res.data.chainIntact ? 'Audit chain is intact ✓' : 'Chain broken!');
    } catch { toast.error('Verification failed'); }
  };

  const toggleExpand = (id: string) => {
    setExpandedRows(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const hasBatchItems = (log: any) =>
    log.metadata?.itemNames?.length > 1 || log.metadata?.items?.length > 1;

  const getBatchItems = (log: any) => {
    if (log.metadata?.items) return log.metadata.items;
    if (log.metadata?.itemNames) return log.metadata.itemNames.map((name: string) => ({
      productName: name,
      quantity: log.metadata.quantity || '-',
    }));
    return [];
  };

  const actionColors: Record<string, string> = {
    'USER LOGIN': 'bg-blue-100 text-blue-700',
    'USER REGISTERED': 'bg-green-100 text-green-700',
    'PRODUCT CREATED': 'bg-green-100 text-green-700',
    'PRODUCT UPDATED': 'bg-orange-100 text-orange-700',
    'PRODUCT DELETED': 'bg-red-100 text-red-700',
    'BULK STOCK IN': 'bg-green-100 text-green-700',
    'BULK STOCK OUT': 'bg-blue-100 text-blue-700',
    'CATEGORY CREATED': 'bg-green-100 text-green-700',
    'CATEGORY DELETED': 'bg-red-100 text-red-700',
    'COMPANY CREATED': 'bg-green-100 text-green-700',
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold">Audit Logs</h1><p className="text-muted-foreground">Track all system activities</p></div>
        <div className="flex gap-2">
          <Button variant={chainStatus?.chainIntact ? 'default' : 'outline'} onClick={verifyChain}>
            <ShieldCheck size={18} className={`mr-2 ${chainStatus?.chainIntact ? 'text-green-500' : ''}`} />
            Verify Chain
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-3 mb-4">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
              <Input placeholder="Search..." className="pl-10" value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
            </div>
            <Select value={filters.action} onValueChange={(v) => setFilters({ ...filters, action: v || '' })}>
              <SelectTrigger className="w-[180px]"><SelectValue placeholder="Action" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Actions</SelectItem>
                {availableActions.map((a) => <SelectItem key={a} value={a}>{a.replace(/_/g, ' ')}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filters.targetType} onValueChange={(v) => setFilters({ ...filters, targetType: v || '' })}>
              <SelectTrigger className="w-[160px]"><SelectValue placeholder="Target Type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Types</SelectItem>
                <SelectItem value="Product">Product</SelectItem>
                <SelectItem value="User">User</SelectItem>
                <SelectItem value="InventoryTransaction">Inventory</SelectItem>
                <SelectItem value="Company">Company</SelectItem>
                <SelectItem value="Category">Category</SelectItem>
                <SelectItem value="Billing">Billing</SelectItem>
              </SelectContent>
            </Select>
            <Button onClick={() => fetchLogs()}>Filter</Button>
          </div>

          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="animate-spin h-8 w-8" /></div>
          ) : logs.length === 0 ? (
            <div className="text-center py-12"><ScrollText size={48} className="mx-auto text-muted-foreground mb-4" /><p>No audit logs found</p></div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    {logs.some(l => hasBatchItems(l)) && <TableHead className="w-8"></TableHead>}
                    <TableHead>Time</TableHead>
                    <TableHead>User</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Target</TableHead>
                    <TableHead>Details</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log: any) => {
                    const isExpandable = hasBatchItems(log);
                    const isExpanded = expandedRows.has(log._id);
                    const items = getBatchItems(log);
                    return (
                      <>
                        <TableRow
                          key={log._id}
                          className={isExpandable ? 'cursor-pointer hover:bg-muted/50' : ''}
                          onClick={() => isExpandable && toggleExpand(log._id)}
                        >
                          {logs.some(l => hasBatchItems(l)) && (
                            <TableCell>
                              {isExpandable ? (
                                <Button variant="ghost" size="icon" className="h-6 w-6">
                                  {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                                </Button>
                              ) : null}
                            </TableCell>
                          )}
                          <TableCell className="text-sm whitespace-nowrap">{new Date(log.createdAt).toLocaleString()}</TableCell>
                          <TableCell>{log.userName}</TableCell>
                          <TableCell>
                            <Badge className={actionColors[log.action] || ''}>
                              {log.action.replace(/_/g, ' ')}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm">
                            {log.targetType}
                            {log.metadata?.name && !log.metadata?.itemNames ? ` - ${log.metadata.name}` : ''}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground max-w-[220px]">
                            {isExpanded ? (
                              <span className="text-xs text-primary font-medium">Showing details below</span>
                            ) : log.metadata?.productName ? (
                              <span>{log.metadata.productName}{log.metadata.quantity ? ` (${log.metadata.quantity})` : ''}</span>
                            ) : log.metadata?.name ? (
                              <span>{log.metadata.name}</span>
                            ) : items.length > 0 ? (
                              <span className="truncate block">
                                {items.slice(0, 2).map((i: any) => i.productName || i).join(', ')}
                                {items.length > 2 ? ` +${items.length - 2} more` : ''}
                              </span>
                            ) : log.metadata?.email ? (
                              <span>{log.metadata.email}</span>
                            ) : (
                              <span className="font-mono">{log._id?.toString().slice(-8) || '-'}</span>
                            )}
                          </TableCell>
                        </TableRow>
                        {isExpanded && items.length > 0 && (
                          <TableRow key={`${log._id}-details`}>
                            <TableCell colSpan={7} className="p-0">
                              <div className="bg-muted/20 px-8 py-3">
                                <Table>
                                  <TableHeader>
                                    <TableRow>
                                      <TableHead className="text-xs">#</TableHead>
                                      <TableHead className="text-xs">Product Name</TableHead>
                                      <TableHead className="text-xs text-right">Quantity</TableHead>
                                      {log.metadata?.items?.[0]?.sku && <TableHead className="text-xs">SKU</TableHead>}
                                    </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                    {items.map((item: any, idx: number) => (
                                      <TableRow key={idx}>
                                        <TableCell className="text-xs text-muted-foreground">{idx + 1}</TableCell>
                                        <TableCell className="text-sm font-medium">{item.productName || item.name || item}</TableCell>
                                        <TableCell className="text-sm text-right">{item.quantity || item.qty || '-'}</TableCell>
                                        {log.metadata?.items?.[0]?.sku && <TableCell className="text-xs font-mono">{item.sku || '-'}</TableCell>}
                                      </TableRow>
                                    ))}
                                  </TableBody>
                                </Table>
                                {log.metadata?.remark && (
                                  <p className="text-xs text-muted-foreground mt-2 px-1">Note: {log.metadata.remark}</p>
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
            </div>
          )}

          {pagination.totalPages > 1 && (
            <div className="flex justify-between items-center mt-4 pt-4 border-t">
              <p className="text-sm text-muted-foreground">Page {pagination.page} of {pagination.totalPages}</p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={pagination.page <= 1} onClick={() => fetchLogs(pagination.page - 1)}>Previous</Button>
                <Button variant="outline" size="sm" disabled={pagination.page >= pagination.totalPages} onClick={() => fetchLogs(pagination.page + 1)}>Next</Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
