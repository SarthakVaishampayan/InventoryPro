'use client';

import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Plus, Trash2, Package, Truck, Loader2, Calendar, FileText, Check, X } from 'lucide-react';
import toast from 'react-hot-toast';

interface LineItem {
  productId: string;
  productName: string;
  quantity: number;
}

export default function StockReceivingPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [lineItems, setLineItems] = useState<LineItem[]>([]);
  const [supplier, setSupplier] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [recordedDate, setRecordedDate] = useState(new Date().toISOString().slice(0, 10));
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [recentReceives, setRecentReceives] = useState<any[]>([]);

  useEffect(() => {
    Promise.all([
      api.get('/products', { limit: 500, sort: 'name' }),
      api.get('/inventory/transactions', { limit: 10, type: 'STOCK_IN' }),
    ]).then(([prodRes, txRes]) => {
      setProducts(prodRes.data);
      setRecentReceives(txRes.data || []);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const addLineItem = () => {
    setLineItems([...lineItems, { productId: '', productName: '', quantity: 1 }]);
  };

  const removeLineItem = (index: number) => {
    setLineItems(lineItems.filter((_, i) => i !== index));
  };

  const updateLineItem = (index: number, field: keyof LineItem, value: any) => {
    const updated = [...lineItems];
    (updated[index] as any)[field] = value;
    if (field === 'productId') {
      const product = products.find((p) => p._id === value);
      updated[index].productName = product?.name || '';
    }
    setLineItems(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = lineItems.filter((item) => item.productId && item.quantity > 0);
    if (validItems.length === 0) {
      toast.error('Add at least one product with quantity');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        items: validItems.map((item) => ({ productId: item.productId, quantity: item.quantity })),
        supplier: supplier || undefined,
        invoiceNumber: invoiceNumber || undefined,
        recordedAt: recordedDate,
      };
      const res = await api.post('/inventory/bulk-stock-in', payload);

      const successCount = res.data?.successCount || res.data?.transactions?.length || 0;
      const errorCount = res.data?.errorCount || 0;

      if (errorCount > 0) {
        toast.error(`${errorCount} item(s) failed. ${successCount} added.`);
      } else {
        toast.success(`Successfully received ${successCount} item(s)!`);
      }

      setLineItems([]);
      setSupplier('');
      setInvoiceNumber('');
      setRecordedDate(new Date().toISOString().slice(0, 10));

      // Refresh recent
      const txRes = await api.get('/inventory/transactions', { limit: 10, type: 'STOCK_IN' });
      setRecentReceives(txRes.data || []);
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const totalQty = lineItems.reduce((sum, item) => sum + (item.quantity || 0), 0);

  if (loading) {
    return <div className="flex justify-center py-20"><Loader2 className="animate-spin h-8 w-8 text-primary" /></div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Stock Receiving</h1>
        <p className="text-muted-foreground">Record incoming stock from consignment or suppliers</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        {/* Main form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package size={18} />
              New Stock Entry
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Meta fields */}
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">Date</Label>
                  <div className="relative">
                    <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <Input type="date" value={recordedDate} onChange={(e) => setRecordedDate(e.target.value)} className="pl-9" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">Supplier (optional)</Label>
                  <div className="relative">
                    <Truck size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <Input value={supplier} onChange={(e) => setSupplier(e.target.value)} placeholder="Supplier name" className="pl-9" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">Invoice/Challan No. (optional)</Label>
                  <div className="relative">
                    <FileText size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <Input value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} placeholder="INV-001" className="pl-9" />
                  </div>
                </div>
              </div>

              {/* Line items */}
              <div className="border rounded-lg overflow-hidden">
                <div className="bg-muted/30 px-4 py-2 flex items-center justify-between">
                  <span className="text-sm font-medium">Items ({lineItems.length})</span>
                  <Button type="button" variant="ghost" size="sm" onClick={addLineItem}>
                    <Plus size={14} className="mr-1" /> Add Product
                  </Button>
                </div>

                {lineItems.length === 0 ? (
                  <div className="p-8 text-center">
                    <Package size={32} className="mx-auto text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground">No items added yet</p>
                    <Button type="button" variant="outline" size="sm" onClick={addLineItem} className="mt-3">
                      <Plus size={14} className="mr-1" /> Add First Product
                    </Button>
                  </div>
                ) : (
                  <div className="divide-y">
                    {lineItems.map((item, i) => (
                      <div key={i} className="flex items-center gap-3 p-3">
                        <span className="text-xs text-muted-foreground w-5 shrink-0">{i + 1}.</span>
                        <div className="flex-1">
                          <Select value={item.productId} onValueChange={(v) => updateLineItem(i, 'productId', v)}>
                            <SelectTrigger>
                              <SelectValue>
                                <span className="flex flex-1 text-left">
                                  {item.productName || <span className="text-muted-foreground">Select product...</span>}
                                </span>
                              </SelectValue>
                            </SelectTrigger>
                            <SelectContent className="min-w-[1500px]">
                              {products.map((p) => (
                                <SelectItem key={p._id} value={p._id} label={p.name}>
                                  {p.name} ({p.sku}) — {p.currentQuantity} in stock
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="w-24">
                          <Input
                            type="number"
                            min="1"
                            value={item.quantity || ''}
                            onChange={(e) => updateLineItem(i, 'quantity', parseInt(e.target.value) || 0)}
                            placeholder="Qty"
                          />
                        </div>
                        <Button type="button" variant="ghost" size="icon" className="h-9 w-9 text-destructive shrink-0" onClick={() => removeLineItem(i)}>
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Summary & Submit */}
              {lineItems.length > 0 && (
                <div className="flex items-center justify-between bg-primary/5 rounded-lg p-3">
                  <div className="text-sm">
                    <span className="text-muted-foreground">Total items: </span>
                    <span className="font-semibold">{lineItems.length}</span>
                    <span className="text-muted-foreground ml-3">Total quantity: </span>
                    <span className="font-semibold">{totalQty}</span>
                  </div>
                  <Button type="submit" disabled={submitting}>
                    {submitting ? <Loader2 className="animate-spin mr-2" size={16} /> : <Check size={16} className="mr-2" />}
                    Receive Stock
                  </Button>
                </div>
              )}
            </form>
          </CardContent>
        </Card>

        {/* Recent receipts sidebar */}
        <div className="space-y-3">
          <h3 className="font-semibold flex items-center gap-2 text-sm">
            <Package size={16} />
            Recent Receives
          </h3>
          <div className="space-y-2">
            {recentReceives.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-4">No recent receipts</p>
            ) : (
              recentReceives.map((tx: any) => (
                <Card key={tx._id} className="hover:shadow-sm transition-shadow">
                  <CardContent className="p-3">
                    <div className="flex items-start justify-between">
                      <div className="text-sm font-medium truncate flex-1">
                        {tx.product?.name || 'Unknown'}
                      </div>
                      <Badge variant="secondary" className="bg-green-100 text-green-700 text-xs shrink-0 ml-2">
                        +{tx.quantity}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2 mt-1 text-[11px] text-muted-foreground">
                      <span>{new Date(tx.createdAt).toLocaleDateString()}</span>
                      {tx.supplier && <><span>·</span><span>{tx.supplier}</span></>}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
