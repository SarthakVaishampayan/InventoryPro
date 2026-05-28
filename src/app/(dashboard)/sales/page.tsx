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
import { Building2, Tags, Search } from 'lucide-react';
import { Plus, Trash2, ShoppingCart, Loader2, Calendar, Check, AlertTriangle, X } from 'lucide-react';
import toast from 'react-hot-toast';

interface LineItem {
  productId: string;
  productName: string;
  quantity: number;
  currentStock: number;
}

export default function SalesPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [companies, setCompanies] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [lineItems, setLineItems] = useState<LineItem[]>([]);
  const [recordedDate, setRecordedDate] = useState(new Date().toISOString().slice(0, 10));
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [recentSales, setRecentSales] = useState<any[]>([]);

  // Filters for product selection
  const [companyFilter, setCompanyFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [showProductPicker, setShowProductPicker] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get('/products', { limit: 500, sort: 'name' }),
      api.get('/companies', { limit: 100 }),
      api.get('/inventory/transactions', { limit: 10, type: 'STOCK_OUT' }),
    ]).then(([prodRes, compRes, txRes]) => {
      setProducts(prodRes.data);
      setCompanies(compRes.data);
      setRecentSales(txRes.data || []);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (companyFilter) {
      api.get(`/categories/company/${companyFilter}`)
        .then((r) => setCategories(r.data))
        .catch(() => setCategories([]));
    } else {
      setCategories([]);
    }
    setCategoryFilter('');
  }, [companyFilter]);

  const filteredProducts = products.filter((p) => {
    const matchesCompany = !companyFilter || p.companyId === companyFilter;
    const matchesCategory = !categoryFilter || p.categoryId === categoryFilter;
    const matchesSearch = !productSearch ||
      p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
      p.sku.toLowerCase().includes(productSearch.toLowerCase());
    return matchesCompany && matchesCategory && matchesSearch;
  });

  const addProductToSale = (product: any) => {
    const existing = lineItems.find((item) => item.productId === product._id);
    if (existing) {
      setLineItems(lineItems.map((item) =>
        item.productId === product._id
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ));
    } else {
      setLineItems([...lineItems, {
        productId: product._id,
        productName: product.name,
        quantity: 1,
        currentStock: product.currentQuantity,
      }]);
    }
    setShowProductPicker(false);
  };

  const removeLineItem = (index: number) => {
    setLineItems(lineItems.filter((_, i) => i !== index));
  };

  const updateQuantity = (index: number, qty: number) => {
    const updated = [...lineItems];
    updated[index].quantity = Math.max(0, qty);
    setLineItems(updated);
  };

  const getCompanyName = (id: string) => companies.find((c) => c._id === id)?.name || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = lineItems.filter((item) => item.productId && item.quantity > 0);
    if (validItems.length === 0) {
      toast.error('Add at least one product with quantity');
      return;
    }

    const insufficientStock = validItems.filter((item) => item.quantity > item.currentStock);
    if (insufficientStock.length > 0) {
      const names = insufficientStock.map((i) => i.productName).join(', ');
      toast.error(`Insufficient stock for: ${names}`);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        items: validItems.map((item) => ({ productId: item.productId, quantity: item.quantity })),
        remarks: `Sale: ${new Date().toLocaleDateString()}`,
        recordedAt: recordedDate,
      };
      const res = await api.post('/inventory/bulk-stock-out', payload);

      const successCount = res.data?.successCount || res.data?.transactions?.length || 0;
      const errorCount = res.data?.errorCount || 0;

      if (errorCount > 0) {
        toast.error(`${errorCount} item(s) failed. ${successCount} sold.`);
      } else {
        toast.success(`Sale completed — ${successCount} item(s) sold!`);
      }

      setLineItems([]);
      setRecordedDate(new Date().toISOString().slice(0, 10));

      // Refresh products and recent sales
      const [prodRes, txRes] = await Promise.all([
        api.get('/products', { limit: 500, sort: 'name' }),
        api.get('/inventory/transactions', { limit: 10, type: 'STOCK_OUT' }),
      ]);
      setProducts(prodRes.data);
      setRecentSales(txRes.data || []);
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
        <h1 className="text-2xl font-bold">Sales</h1>
        <p className="text-muted-foreground">Register sales — reduce stock quantities</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        {/* Main form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShoppingCart size={18} />
              New Sale
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Date */}
              <div className="flex items-center gap-4">
                <div className="space-y-1.5 w-48">
                  <Label className="text-xs text-muted-foreground">Sale Date</Label>
                  <div className="relative">
                    <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <Input type="date" value={recordedDate} onChange={(e) => setRecordedDate(e.target.value)} className="pl-9" />
                  </div>
                </div>
              </div>

              {/* Product picker filters */}
              <div className="flex flex-wrap gap-2 items-center">
                <div className="w-44">
                  <Select value={companyFilter} onValueChange={(v) => setCompanyFilter(v || '')}>
                    <SelectTrigger className="h-8 text-xs">
                      <Building2 size={12} className="shrink-0" />
                      <span className="flex-1 text-left truncate">{companyFilter ? (companies.find(c => c._id === companyFilter)?.name || companyFilter) : <span className="text-muted-foreground">All Companies</span>}</span>
                      <SelectValue className="sr-only" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">All Companies</SelectItem>
                      {companies.map((c) => (
                        <SelectItem key={c._id} value={c._id} label={c.name}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="w-44">
                  <Select value={categoryFilter} onValueChange={(v) => setCategoryFilter(v || '')} disabled={!companyFilter}>
                    <SelectTrigger className="h-8 text-xs">
                      <Tags size={12} className="shrink-0" />
                      <span className="flex-1 text-left truncate">{categoryFilter ? (categories.find(c => c._id === categoryFilter)?.name || categoryFilter) : <span className="text-muted-foreground">All Categories</span>}</span>
                      <SelectValue className="sr-only" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">All Categories</SelectItem>
                      {categories.map((cat) => (
                        <SelectItem key={cat._id} value={cat._id} label={cat.name}>{cat.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="relative flex-1 max-w-xs">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search product..."
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    className="pl-9 h-8 text-xs"
                  />
                </div>
              </div>

              {/* Quick add from filtered products */}
              {filteredProducts.length > 0 && (
                <div className="border rounded-lg max-h-40 overflow-y-auto">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-1 p-1">
                    {filteredProducts.slice(0, 20).map((p) => (
                      <button
                        key={p._id}
                        type="button"
                        onClick={() => addProductToSale(p)}
                        className="text-left px-2 py-1.5 rounded text-xs hover:bg-primary/10 transition-colors flex items-center gap-1.5"
                      >
                        <span className="font-medium truncate flex-1">{p.name}</span>
                        <span className="text-muted-foreground shrink-0">{p.currentQuantity}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Line items table */}
              {lineItems.length > 0 && (
                <div className="border rounded-lg overflow-hidden">
                  <div className="bg-muted/30 px-4 py-2 flex items-center justify-between">
                    <span className="text-sm font-medium">Sale Items ({lineItems.length})</span>
                  </div>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-xs">Product</TableHead>
                        <TableHead className="text-xs w-20">In Stock</TableHead>
                        <TableHead className="text-xs w-20">Quantity</TableHead>
                        <TableHead className="w-10"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {lineItems.map((item, i) => (
                        <TableRow key={i}>
                          <TableCell className="text-sm font-medium">
                            {item.productName}
                            {item.quantity > item.currentStock && (
                              <Badge variant="destructive" className="ml-2 text-[10px]">
                                <AlertTriangle size={10} className="mr-0.5" /> Insufficient
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-sm">{item.currentStock}</TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              min="0"
                              max={item.currentStock}
                              value={item.quantity || ''}
                              onChange={(e) => updateQuantity(i, parseInt(e.target.value) || 0)}
                              className="h-8 w-20 text-sm"
                            />
                          </TableCell>
                          <TableCell>
                            <Button type="button" variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => removeLineItem(i)}>
                              <X size={14} />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}

              {lineItems.length === 0 && (
                <div className="p-8 text-center border rounded-lg">
                  <ShoppingCart size={32} className="mx-auto text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground">Click a product above to add it to the sale</p>
                </div>
              )}

              {/* Submit */}
              {lineItems.length > 0 && (
                <div className="flex items-center justify-between bg-primary/5 rounded-lg p-3">
                  <div className="text-sm">
                    <span className="text-muted-foreground">Items: </span>
                    <span className="font-semibold">{lineItems.length}</span>
                    <span className="text-muted-foreground ml-3">Total quantity: </span>
                    <span className="font-semibold">{totalQty}</span>
                  </div>
                  <Button type="submit" disabled={submitting}>
                    {submitting ? <Loader2 className="animate-spin mr-2" size={16} /> : <Check size={16} className="mr-2" />}
                    Complete Sale
                  </Button>
                </div>
              )}
            </form>
          </CardContent>
        </Card>

        {/* Recent sales sidebar */}
        <div className="space-y-3">
          <h3 className="font-semibold flex items-center gap-2 text-sm">
            <ShoppingCart size={16} />
            Recent Sales
          </h3>
          <div className="space-y-2">
            {recentSales.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-4">No recent sales</p>
            ) : (
              recentSales.map((tx: any) => (
                <Card key={tx._id} className="hover:shadow-sm transition-shadow">
                  <CardContent className="p-3">
                    <div className="flex items-start justify-between">
                      <div className="text-sm font-medium truncate flex-1">
                        {tx.product?.name || 'Unknown'}
                      </div>
                      <Badge variant="secondary" className="bg-blue-100 text-blue-700 text-xs shrink-0 ml-2">
                        -{tx.quantity}
                      </Badge>
                    </div>
                    <div className="text-[11px] text-muted-foreground mt-1">
                      {new Date(tx.createdAt).toLocaleDateString()}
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
