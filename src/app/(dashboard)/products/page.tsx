'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Plus, Search, Edit2, Trash2, Loader2, Package, Building2, Tags, Barcode, X } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AllItemsPage() {
  const router = useRouter();
  const [products, setProducts] = useState<any[]>([]);
  const [companies, setCompanies] = useState<any[]>([]);
  const [allCategories, setAllCategories] = useState<any[]>([]);
  const [categoryNameMap, setCategoryNameMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [stockStatus, setStockStatus] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 0 });

  const [showDialog, setShowDialog] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [dialogCategories, setDialogCategories] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    name: '', minimumQuantity: 5,
    unit: 'pcs', description: '', companyId: '', categoryId: '',
  });

  const buildCategoryMap = (cats: any[]) => {
    const map: Record<string, string> = {};
    cats.forEach((c) => { if (c._id) map[c._id] = c.name; });
    return map;
  };

  useEffect(() => {
    api.get('/companies', { limit: 100 }).then((r) => setCompanies(r.data)).catch(() => {});
    api.get('/categories', { limit: 1000 }).then((r) => {
      const cats = r.data;
      setAllCategories(cats);
      setCategoryNameMap(buildCategoryMap(cats));
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (companyFilter) {
      api.get(`/categories/company/${companyFilter}`)
        .then((r) => setAllCategories(r.data))
        .catch(() => setAllCategories([]));
    } else {
      api.get('/categories', { limit: 100 })
        .then((r) => setAllCategories(r.data))
        .catch(() => {});
    }
    setCategoryFilter('');
  }, [companyFilter]);

  const handleCompanyChange = async (companyId: string) => {
    setFormData({ ...formData, companyId: companyId || '', categoryId: '' });
    if (companyId) {
      try {
        const r = await api.get(`/categories/company/${companyId}`);
        setDialogCategories(r.data);
      } catch {
        setDialogCategories([]);
      }
    } else {
      setDialogCategories([]);
    }
  };

  const fetchProducts = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params: any = { page, limit: 20, sort: 'createdAt', order: 'desc' };
      if (search) params.search = search;
      if (stockStatus) params.stockStatus = stockStatus;
      if (companyFilter) params.companyId = companyFilter;
      if (categoryFilter) params.categoryId = categoryFilter;
      const response = await api.get('/products', params);
      setProducts(response.data);
      setPagination(response.pagination);
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  }, [search, stockStatus, companyFilter, categoryFilter]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = {
        ...formData,
        companyId: formData.companyId || undefined,
        categoryId: formData.categoryId || undefined,
      };
      if (editingProduct) {
        await api.put(`/products/${editingProduct._id}`, data);
        toast.success('Product updated');
      } else {
        await api.post('/products', data);
        toast.success('Product created — unique code generated');
      }
      setShowDialog(false);
      setEditingProduct(null);
      setFormData({ name: '', minimumQuantity: 5, unit: 'pcs', description: '', companyId: '', categoryId: '' });
      fetchProducts();
    } catch (error: any) { toast.error(error.message); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure?')) return;
    try {
      await api.delete(`/products/${id}`);
      toast.success('Product deleted');
      fetchProducts();
    } catch (error: any) { toast.error(error.message); }
  };

  const openEdit = async (product: any) => {
    setEditingProduct(product);
    setFormData({
      name: product.name, minimumQuantity: product.minimumQuantity,
      unit: product.unit, description: product.description || '',
      companyId: product.companyId || '', categoryId: product.categoryId || '',
    });
    if (product.companyId) {
      try {
        const r = await api.get(`/categories/company/${product.companyId}`);
        setDialogCategories(r.data);
      } catch {
        setDialogCategories([]);
      }
    } else {
      setDialogCategories([]);
    }
    setShowDialog(true);
  };

  const clearFilters = () => {
    setSearch('');
    setStockStatus('');
    setCompanyFilter('');
    setCategoryFilter('');
  };

  const hasFilters = search || stockStatus || companyFilter || categoryFilter;

  const getCompanyName = (id: string) => companies.find((c) => c._id === id)?.name || 'Unknown';
  const getCategoryName = (id: string) => categoryNameMap[id] || 'Unknown';

  const getStockBadge = (product: any) => {
    if (product.currentQuantity === 0) return <Badge variant="destructive" className="text-[10px] px-1.5">Out of Stock</Badge>;
    if (product.currentQuantity <= product.minimumQuantity) return <Badge variant="secondary" className="text-[10px] px-1.5 bg-orange-100 text-orange-700">Low</Badge>;
    return <Badge variant="default" className="text-[10px] px-1.5 bg-green-100 text-green-700">In Stock</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">All Items</h1>
          <p className="text-muted-foreground">Browse and manage all products across companies</p>
        </div>
        <Button onClick={async () => {
          setEditingProduct(null);
          setFormData({ name: '', minimumQuantity: 5, unit: 'pcs', description: '', companyId: '', categoryId: '' });
          setDialogCategories([]);
          setShowDialog(true);
        }}>
          <Plus size={18} className="mr-2" /> Add Product
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-3 items-end">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
              <Input
                placeholder="Search by name or code..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="w-[180px]">
              <Select value={companyFilter} onValueChange={(v) => setCompanyFilter(v || '')}>
                <SelectTrigger>
                  <Building2 size={14} className="shrink-0" />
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
            <div className="w-[180px]">
              <Select value={categoryFilter} onValueChange={(v) => setCategoryFilter(v || '')} disabled={!companyFilter}>
                <SelectTrigger>
                  <Tags size={14} className="shrink-0" />
                  <span className="flex-1 text-left truncate">{categoryFilter ? (allCategories.find(c => c._id === categoryFilter)?.name || categoryFilter) : <span className="text-muted-foreground">All Categories</span>}</span>
                  <SelectValue className="sr-only" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Categories</SelectItem>
                  {allCategories.map((cat) => (
                    <SelectItem key={cat._id} value={cat._id} label={cat.name}>{cat.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="w-[150px]">
              <Select value={stockStatus} onValueChange={(v) => setStockStatus(v || '')}>
                <SelectTrigger><SelectValue placeholder="Stock Status" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Stock</SelectItem>
                  <SelectItem value="in_stock">In Stock</SelectItem>
                  <SelectItem value="low_stock">Low Stock</SelectItem>
                  <SelectItem value="out_of_stock">Out of Stock</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="text-muted-foreground">
                <X size={16} className="mr-1" /> Clear
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Products Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="animate-spin h-8 w-8 text-primary" /></div>
          ) : products.length === 0 ? (
            <div className="text-center py-12">
              <Package size={48} className="mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">
                {hasFilters ? 'No products match your filters' : 'No products yet'}
              </h3>
              <p className="text-muted-foreground mb-4">
                {hasFilters ? 'Try adjusting your search or filters' : 'Add your first product to get started'}
              </p>
              {!hasFilters && (
                <Button onClick={async () => {
                  setEditingProduct(null);
                  setFormData({ name: '', minimumQuantity: 5, unit: 'pcs', description: '', companyId: '', categoryId: '' });
                  setDialogCategories([]);
                  setShowDialog(true);
                }}>
                  <Plus size={18} className="mr-2" /> Add Product
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Code</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Company</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>In Stock</TableHead>
                    <TableHead>Min. Qty</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products.map((product) => (
                    <TableRow key={product._id} className="group">
                      <TableCell>
                        <div className="flex items-center gap-1 font-mono text-xs">
                          <Barcode size={12} className="text-muted-foreground shrink-0" />
                          <span>{product.sku}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <p className="font-medium">{product.name}</p>
                        {product.description && (
                          <p className="text-xs text-muted-foreground truncate max-w-[160px]">{product.description}</p>
                        )}
                      </TableCell>
                      <TableCell>
                        {product.companyId ? (
                          <button
                            onClick={() => router.push(`/companies/${product.companyId}`)}
                            className="flex items-center gap-1 text-sm hover:text-primary transition-colors"
                          >
                            <Building2 size={12} />
                            {getCompanyName(product.companyId)}
                          </button>
                        ) : (
                          <span className="text-xs text-muted-foreground italic">Direct</span>
                        )}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {product.categoryId ? getCategoryName(product.categoryId) : <span className="italic">—</span>}
                      </TableCell>
                      <TableCell>
                        <span className={product.currentQuantity <= product.minimumQuantity ? 'text-orange-600 font-medium' : 'font-medium'}>
                          {product.currentQuantity} {product.unit}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{product.minimumQuantity}</TableCell>
                      <TableCell>{getStockBadge(product)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(product)}>
                            <Edit2 size={14} />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDelete(product._id)}>
                            <Trash2 size={14} />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex justify-between items-center">
          <p className="text-sm text-muted-foreground">
            Showing {(pagination.page - 1) * 20 + 1} to {Math.min(pagination.page * 20, pagination.total)} of {pagination.total}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={pagination.page <= 1} onClick={() => fetchProducts(pagination.page - 1)}>Previous</Button>
            <Button variant="outline" size="sm" disabled={pagination.page >= pagination.totalPages} onClick={() => fetchProducts(pagination.page + 1)}>Next</Button>
          </div>
        </div>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={showDialog} onOpenChange={(open) => { if (!open) { setShowDialog(false); setEditingProduct(null); } }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingProduct ? 'Edit Product' : 'Add Product'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label>Product Name <span className="text-destructive">*</span></Label>
                <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required placeholder="Product name" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Company</Label>
                  <Select value={formData.companyId} onValueChange={(v) => handleCompanyChange(v || '')}>
                    <SelectTrigger>
                      <SelectValue>
                        <span className="flex flex-1 text-left">
                          {formData.companyId
                            ? (companies.find(c => c._id === formData.companyId)?.name || formData.companyId)
                            : <span className="text-muted-foreground">Direct product</span>}
                        </span>
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">Direct (no company)</SelectItem>
                      {companies.map((c) => (
                        <SelectItem key={c._id} value={c._id} label={c.name}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select
                    value={formData.categoryId}
                    onValueChange={(v) => setFormData({ ...formData, categoryId: v || '' })}
                    disabled={!formData.companyId}
                  >
                    <SelectTrigger>
                      <SelectValue>
                        {formData.categoryId
                          ? (dialogCategories.find(c => c._id === formData.categoryId)?.name || formData.categoryId)
                          : <span className="text-muted-foreground">No category</span>}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">No category</SelectItem>
                      {dialogCategories.map((cat: any) => (
                        <SelectItem key={cat._id} value={cat._id} label={cat.name}>{cat.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Minimum Quantity <span className="text-xs text-muted-foreground">(low stock alert)</span></Label>
                  <Input type="number" min="0" value={formData.minimumQuantity}
                    onChange={(e) => setFormData({ ...formData, minimumQuantity: parseInt(e.target.value) || 0 })} />
                </div>
                <div className="space-y-2">
                  <Label>Unit</Label>
                  <Select value={formData.unit} onValueChange={(v) => setFormData({ ...formData, unit: v || 'pcs' })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pcs">Pieces</SelectItem>
                      <SelectItem value="kg">Kilograms</SelectItem>
                      <SelectItem value="ltr">Liters</SelectItem>
                      <SelectItem value="m">Meters</SelectItem>
                      <SelectItem value="box">Box</SelectItem>
                      <SelectItem value="pack">Pack</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Input value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
              </div>
              <div className="bg-muted/30 rounded-lg p-3 text-xs text-muted-foreground flex items-center gap-2">
                <Barcode size={14} />
                <span>A unique product code (<strong>PRD-XXXXXX</strong>) will be auto-generated.</span>
              </div>
            </div>
            <DialogFooter>
              <Button type="submit">{editingProduct ? 'Update' : 'Create'} Product</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
