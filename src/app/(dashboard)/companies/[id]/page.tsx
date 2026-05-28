'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Building2, Package, Tags, Plus, Search, Edit2, Trash2, Loader2,
  ArrowLeft, ChevronRight, Grid3X3, List, Barcode,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function CompanyDetailPage() {
  const params = useParams();
  const router = useRouter();
  const companyId = params.id as string;

  const [company, setCompany] = useState<any>(null);
  const [categories, setCategories] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const [showCategoryDialog, setShowCategoryDialog] = useState(false);
  const [editingCategory, setEditingCategory] = useState<any>(null);
  const [categoryForm, setCategoryForm] = useState({ name: '', description: '' });

  const [showProductDialog, setShowProductDialog] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [productForm, setProductForm] = useState({
    name: '', minimumQuantity: 5, unit: 'pcs', description: '', categoryId: '',
  });

  const fetchCompanyDetail = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/companies/${companyId}/detail`);
      setCompany(response.data.company);
      setCategories(response.data.categories);
      setProducts(response.data.products);
    } catch (error: any) {
      toast.error('Failed to load company');
      router.push('/companies');
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchCompanyDetail(); }, [companyId]);

  const categoryNameMap = Object.fromEntries(
    categories.map((c) => [c._id, c.name])
  );
  const getCategoryName = (id: string) => categoryNameMap[id];

  const filteredProducts = products.filter((p: any) => {
    const matchesSearch = !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.sku || '').toLowerCase().includes(search.toLowerCase());
    const matchesCategory = !activeCategory || p.categoryId === activeCategory;
    return matchesSearch && matchesCategory;
  });

  const productsInCategory = (categoryId: string) =>
    products.filter((p) => p.categoryId === categoryId);

  const handleCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingCategory) {
        await api.put(`/categories/${editingCategory._id}`, categoryForm);
        toast.success('Category updated');
      } else {
        await api.post('/categories', { ...categoryForm, companyId });
        toast.success('Category created');
      }
      setShowCategoryDialog(false);
      setEditingCategory(null);
      setCategoryForm({ name: '', description: '' });
      fetchCompanyDetail();
    } catch (error: any) { toast.error(error.message); }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!confirm('Delete this category?')) return;
    try {
      await api.delete(`/categories/${id}`);
      toast.success('Category deleted');
      if (activeCategory === id) setActiveCategory(null);
      fetchCompanyDetail();
    } catch (error: any) { toast.error(error.message); }
  };

  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = {
        ...productForm,
        companyId,
        categoryId: productForm.categoryId || undefined,
      };
      if (editingProduct) {
        await api.put(`/products/${editingProduct._id}`, data);
        toast.success('Product updated');
      } else {
        await api.post('/products', data);
        toast.success('Product created — unique code auto-generated');
      }
      setShowProductDialog(false);
      setEditingProduct(null);
      setProductForm({
        name: '', minimumQuantity: 5, unit: 'pcs', description: '', categoryId: '',
      });
      fetchCompanyDetail();
    } catch (error: any) { toast.error(error.message); }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm('Delete this product?')) return;
    try {
      await api.delete(`/products/${id}`);
      toast.success('Product deleted');
      fetchCompanyDetail();
    } catch (error: any) { toast.error(error.message); }
  };

  const openEditProduct = (product: any) => {
    setEditingProduct(product);
    setProductForm({
      name: product.name, minimumQuantity: product.minimumQuantity,
      unit: product.unit, description: product.description || '',
      categoryId: product.categoryId || '',
    });
    setShowProductDialog(true);
  };

  if (loading) {
    return <div className="flex justify-center py-20"><Loader2 className="animate-spin h-8 w-8 text-primary" /></div>;
  }

  if (!company) return null;

  const activeCategoryName = activeCategory
    ? categories.find((c) => c._id === activeCategory)?.name || 'Unknown'
    : 'All Items';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push('/companies')}>
            <ArrowLeft size={20} />
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <Building2 size={20} className="text-primary" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">{company.name}</h1>
                <p className="text-sm text-muted-foreground">
                  {products.length} products &middot; {categories.length} categories
                </p>
              </div>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => { setEditingProduct(null); setProductForm({ name: '', minimumQuantity: 5, unit: 'pcs', description: '', categoryId: activeCategory || '' }); setShowProductDialog(true); }}>
            <Plus size={18} className="mr-2" /> Add Product
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-[280px_1fr] gap-6">
        {/* Categories Sidebar */}
        <Card className="h-fit">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold flex items-center gap-2">
                <Tags size={16} />
                Categories
              </h3>
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setEditingCategory(null); setCategoryForm({ name: '', description: '' }); setShowCategoryDialog(true); }}>
                <Plus size={16} />
              </Button>
            </div>

            <button
              onClick={() => setActiveCategory(null)}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors mb-1 ${
                !activeCategory
                  ? 'bg-primary/10 text-primary font-medium'
                  : 'hover:bg-muted text-muted-foreground'
              }`}
            >
              <Package size={16} />
              <span className="flex-1 text-left">All Items</span>
              <Badge variant="secondary" className="text-xs">{products.length}</Badge>
            </button>

            <div className="space-y-0.5 mt-1">
              {categories.map((cat) => (
                <div key={cat._id} className="group flex items-center">
                  <button
                    onClick={() => setActiveCategory(cat._id)}
                    className={`flex-1 flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                      activeCategory === cat._id
                        ? 'bg-primary/10 text-primary font-medium'
                        : 'hover:bg-muted text-muted-foreground'
                    }`}
                  >
                    <Tags size={14} />
                    <span className="flex-1 text-left">{cat.name}</span>
                    <Badge variant="secondary" className="text-xs">
                      {productsInCategory(cat._id).length}
                    </Badge>
                  </button>
                  <div className="hidden group-hover:flex items-center gap-0.5">
                    <Button variant="ghost" size="icon" className="h-7 w-7"
                      onClick={() => { setEditingCategory(cat); setCategoryForm({ name: cat.name, description: cat.description || '' }); setShowCategoryDialog(true); }}>
                      <Edit2 size={12} />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive"
                      onClick={() => handleDeleteCategory(cat._id)}>
                      <Trash2 size={12} />
                    </Button>
                  </div>
                </div>
              ))}
              {categories.length === 0 && (
                <p className="text-xs text-muted-foreground text-center py-4">No categories yet</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Products Area */}
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
              <Input
                placeholder={`Search in ${activeCategoryName}...`}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex border rounded-lg">
              <Button variant={viewMode === 'grid' ? 'default' : 'ghost'} size="icon" className="h-9 w-9 rounded-r-none" onClick={() => setViewMode('grid')}>
                <Grid3X3 size={16} />
              </Button>
              <Button variant={viewMode === 'list' ? 'default' : 'ghost'} size="icon" className="h-9 w-9 rounded-l-none" onClick={() => setViewMode('list')}>
                <List size={16} />
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>{company.name}</span>
            {activeCategory && (
              <>
                <ChevronRight size={14} />
                <span className="text-foreground font-medium">{activeCategoryName}</span>
              </>
            )}
          </div>

          {filteredProducts.length === 0 ? (
            <div className="text-center py-16">
              <Package size={48} className="mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No products found</h3>
              <p className="text-muted-foreground mb-4">
                {activeCategory
                  ? 'Add a product to this category'
                  : 'Add your first product to this company'}
              </p>
              <Button onClick={() => { setEditingProduct(null); setProductForm({ name: '', minimumQuantity: 5, unit: 'pcs', description: '', categoryId: activeCategory || '' }); setShowProductDialog(true); }}>
                <Plus size={18} className="mr-2" /> Add Product
              </Button>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((product) => {
                const catName = getCategoryName(product.categoryId);
                return (
                  <Card key={product._id} className="group hover:shadow-md transition-all">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="w-10 h-10 rounded-lg bg-primary/5 flex items-center justify-center">
                          <Package size={20} className="text-primary/60" />
                        </div>
                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEditProduct(product)}>
                            <Edit2 size={14} />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDeleteProduct(product._id)}>
                            <Trash2 size={14} />
                          </Button>
                        </div>
                      </div>
                      <h4 className="font-medium text-sm mb-1 truncate">{product.name}</h4>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground mb-2">
                        <Barcode size={12} />
                        <span className="font-mono">{product.sku}</span>
                      </div>
                      {catName && (
                        <div className="flex items-center gap-1 text-xs text-muted-foreground mb-2">
                          <Tags size={12} className="shrink-0" />
                          <span>{catName}</span>
                        </div>
                      )}
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-1">
                          <span className={product.currentQuantity <= product.minimumQuantity ? 'text-orange-600 font-semibold' : 'text-lg font-bold'}>
                            {product.currentQuantity}
                          </span>
                          <span className="text-xs text-muted-foreground">{product.unit}</span>
                        </div>
                        <span className="text-xs text-muted-foreground">Min: {product.minimumQuantity}</span>
                      </div>
                      {product.currentQuantity === 0 ? (
                        <Badge variant="destructive" className="w-full justify-center">Out of Stock</Badge>
                      ) : product.currentQuantity <= product.minimumQuantity ? (
                        <Badge variant="secondary" className="w-full justify-center bg-orange-100 text-orange-700">Low Stock</Badge>
                      ) : (
                        <Badge variant="default" className="w-full justify-center bg-green-100 text-green-700">In Stock</Badge>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : (
            <Card>
              <CardContent className="p-0">
                <table className="w-full">
                  <thead>
                    <tr className="border-b text-xs text-muted-foreground">
                      <th className="text-left font-medium px-4 py-3">Code</th>
                      <th className="text-left font-medium px-4 py-3">Name</th>
                      <th className="text-left font-medium px-4 py-3">Category</th>
                      <th className="text-left font-medium px-4 py-3">In Stock</th>
                      <th className="text-left font-medium px-4 py-3">Min. Qty</th>
                      <th className="text-right font-medium px-4 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.map((product) => {
                      const catName = getCategoryName(product.categoryId);
                      return (
                        <tr key={product._id} className="border-b last:border-0 hover:bg-muted/50 transition-colors">
                          <td className="px-4 py-3 font-mono text-sm">{product.sku}</td>
                          <td className="px-4 py-3 font-medium">{product.name}</td>
                          <td className="px-4 py-3 text-sm text-muted-foreground">
                            {catName || <span className="italic">Uncategorized</span>}
                          </td>
                          <td className="px-4 py-3">
                            <span className={product.currentQuantity <= product.minimumQuantity ? 'text-orange-600 font-semibold' : ''}>
                              {product.currentQuantity} {product.unit}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm text-muted-foreground">{product.minimumQuantity}</td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex justify-end gap-1">
                              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEditProduct(product)}>
                                <Edit2 size={14} />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDeleteProduct(product._id)}>
                                <Trash2 size={14} />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Category Dialog */}
      <Dialog open={showCategoryDialog} onOpenChange={setShowCategoryDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editingCategory ? 'Edit Category' : 'Add Category'}</DialogTitle></DialogHeader>
          <form onSubmit={handleCategorySubmit}>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label>Category Name</Label>
                <Input value={categoryForm.name} onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })} required placeholder="e.g. Electronics, Clothing" />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Input value={categoryForm.description} onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })} />
              </div>
            </div>
            <DialogFooter><Button type="submit">{editingCategory ? 'Update' : 'Create'} Category</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Product Dialog */}
      <Dialog open={showProductDialog} onOpenChange={setShowProductDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingProduct ? 'Edit Product' : 'Add Product'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleProductSubmit}>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label>Product Name</Label>
                <Input value={productForm.name} onChange={(e) => setProductForm({ ...productForm, name: e.target.value })} required placeholder="Product name" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select value={productForm.categoryId} onValueChange={(v) => setProductForm({ ...productForm, categoryId: v || '' })}>
                    <SelectTrigger>
                      <SelectValue>
                        <span className="flex flex-1 text-left">
                          {productForm.categoryId
                            ? (categories.find(c => c._id === productForm.categoryId)?.name || productForm.categoryId)
                            : <span className="text-muted-foreground">No category</span>}
                        </span>
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">No category (direct product)</SelectItem>
                      {categories.map((cat) => (
                        <SelectItem key={cat._id} value={cat._id} label={cat.name}>{cat.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Unit</Label>
                  <Select value={productForm.unit} onValueChange={(v) => setProductForm({ ...productForm, unit: v || 'pcs' })}>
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
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Minimum Quantity</Label>
                  <Input type="number" min="0" value={productForm.minimumQuantity}
                    onChange={(e) => setProductForm({ ...productForm, minimumQuantity: parseInt(e.target.value) || 0 })} />
                </div>
                <div className="space-y-2">
                  <Label>Unique Code</Label>
                  <div className="flex items-center h-10 px-3 rounded-lg border bg-muted/30 text-sm font-mono text-muted-foreground">
                    Auto-generated (PRD-XXXXXX)
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Input value={productForm.description} onChange={(e) => setProductForm({ ...productForm, description: e.target.value })} />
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
