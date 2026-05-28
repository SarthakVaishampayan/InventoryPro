'use client';

import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import {
  BarChart3, Download, Loader2, Package, Building2, Tags,
  TrendingUp, TrendingDown, Filter, CalendarDays,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import toast from 'react-hot-toast';

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'];

export default function ReportsPage() {
  const [companies, setCompanies] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState<any>(null);
  const [perDayData, setPerDayData] = useState<any>(null);

  // Filters
  const [filters, setFilters] = useState({
    companyId: '',
    categoryId: '',
    productId: '',
    startDate: '',
    endDate: '',
    groupBy: 'product' as string,
  });

  const isPerDay = filters.groupBy === 'per-day';

  useEffect(() => {
    Promise.all([
      api.get('/companies', { limit: 200, sort: 'name' }),
      api.get('/categories', { limit: 500, sort: 'name' }),
    ]).then(([companiesRes, categoriesRes]) => {
      setCompanies(companiesRes.data || []);
      setCategories(categoriesRes.data || []);
    }).catch(() => {});
  }, []);

  const fetchProducts = useCallback(async () => {
    if (!filters.companyId) { setProducts([]); return; }
    try {
      const res = await api.get('/products', { companyId: filters.companyId, limit: 500 });
      setProducts(res.data || []);
    } catch { setProducts([]); }
  }, [filters.companyId]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  // Auto-load product report on mount
  useEffect(() => {
    fetchReport('product');
  }, []);

  const fetchReport = async (groupBy: 'product' | 'category' | 'company') => {
    setLoading(true);
    setFilters(f => ({ ...f, groupBy }));
    try {
      const params: any = { groupBy };
      if (filters.companyId) params.companyId = filters.companyId;
      if (filters.categoryId) params.categoryId = filters.categoryId;
      if (filters.productId) params.productId = filters.productId;
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;

      const res = await api.get('/reports/summary', params);
      setReportData(res.data);
    } catch (err: any) {
      toast.error(err.message || 'Failed to load report');
    } finally {
      setLoading(false);
    }
  };

  const fetchPerDayReport = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (filters.companyId) params.companyId = filters.companyId;
      if (filters.categoryId) params.categoryId = filters.categoryId;
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;

      const res = await api.get('/reports/per-day', params);
      setPerDayData(res.data);
    } catch (err: any) {
      toast.error(err.message || 'Failed to load per-day report');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = () => {
    if (isPerDay) {
      fetchPerDayReport();
    } else {
      fetchReport(filters.groupBy as any);
    }
  };

  const handleTabChange = (v: string) => {
    setFilters(f => ({ ...f, groupBy: v }));
    if (v === 'per-day') {
      setReportData(null);
      fetchPerDayReport();
    } else {
      setPerDayData(null);
      fetchReport(v as any);
    }
  };

  const filteredCategories = filters.companyId
    ? categories.filter(c => c.companyId === filters.companyId)
    : categories;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Reports</h1>
          <p className="text-muted-foreground">Track stock movements by product, category, company, or per day</p>
        </div>
        <Button variant="outline" disabled>
          <Download size={18} className="mr-2" /> Export
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-6">
            <div className="space-y-1.5">
              <Label className="text-xs">Company</Label>
              <Select value={filters.companyId} onValueChange={(v) => setFilters({ ...filters, companyId: v || '', categoryId: '', productId: '' })}>
                <SelectTrigger>
                  <span className="flex-1 text-left truncate">{filters.companyId ? (companies.find(c => c._id === filters.companyId)?.name || filters.companyId) : <span className="text-muted-foreground">All Companies</span>}</span>
                  <SelectValue className="sr-only" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Companies</SelectItem>
                  {companies.map(c => (
                    <SelectItem key={c._id} value={c._id} label={c.name}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Category</Label>
              <Select value={filters.categoryId} onValueChange={(v) => setFilters({ ...filters, categoryId: v || '' })}>
                <SelectTrigger>
                  <span className="flex-1 text-left truncate">{filters.categoryId ? (filteredCategories.find(c => c._id === filters.categoryId)?.name || filters.categoryId) : <span className="text-muted-foreground">All Categories</span>}</span>
                  <SelectValue className="sr-only" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Categories</SelectItem>
                  {filteredCategories.map(c => (
                    <SelectItem key={c._id} value={c._id} label={c.name}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {!isPerDay && (
              <div className="space-y-1.5">
                <Label className="text-xs">Product</Label>
                <Select value={filters.productId} onValueChange={(v) => setFilters({ ...filters, productId: v || '' })}>
                  <SelectTrigger>
                    <span className="flex-1 text-left truncate">{filters.productId ? (products.find(p => p._id === filters.productId)?.name || filters.productId) : <span className="text-muted-foreground">All Products</span>}</span>
                    <SelectValue className="sr-only" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All Products</SelectItem>
                    {products.map(p => (
                      <SelectItem key={p._id} value={p._id} label={p.name}>{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-1.5">
              <Label className="text-xs">Start Date</Label>
              <Input type="date" value={filters.startDate} onChange={(e) => setFilters({ ...filters, startDate: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">End Date</Label>
              <Input type="date" value={filters.endDate} onChange={(e) => setFilters({ ...filters, endDate: e.target.value })} />
            </div>
            <div className="flex items-end">
              <Button onClick={handleGenerate} className="w-full gap-2">
                <Filter size={16} /> Generate
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Report Content */}
      <Tabs value={filters.groupBy} onValueChange={handleTabChange}>
        <TabsList>
          <TabsTrigger value="product">
            <Package size={16} className="mr-2" /> By Product
          </TabsTrigger>
          <TabsTrigger value="category">
            <Tags size={16} className="mr-2" /> By Category
          </TabsTrigger>
          <TabsTrigger value="company">
            <Building2 size={16} className="mr-2" /> By Company
          </TabsTrigger>
          <TabsTrigger value="per-day">
            <CalendarDays size={16} className="mr-2" /> Per Day
          </TabsTrigger>
        </TabsList>

        <TabsContent value={filters.groupBy} className="mt-4">
          {loading ? (
            <div className="flex justify-center py-16"><Loader2 className="animate-spin h-8 w-8" /></div>
          ) : isPerDay ? (
            perDayData ? (
              <div className="space-y-6">
                {/* Summary Cards */}
                {perDayData.summary && (
                  <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
                    <Card>
                      <CardContent className="p-4 flex items-center gap-3">
                        <TrendingUp size={20} className="text-green-600" />
                        <div>
                          <p className="text-xs text-muted-foreground">Total Stock In</p>
                          <p className="text-xl font-bold">{perDayData.summary.totalStockIn || 0}</p>
                        </div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="p-4 flex items-center gap-3">
                        <TrendingDown size={20} className="text-blue-600" />
                        <div>
                          <p className="text-xs text-muted-foreground">Total Stock Out</p>
                          <p className="text-xl font-bold">{perDayData.summary.totalStockOut || 0}</p>
                        </div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="p-4 flex items-center gap-3">
                        <CalendarDays size={20} className="text-primary" />
                        <div>
                          <p className="text-xs text-muted-foreground">Net Movement</p>
                          <p className="text-xl font-bold">{perDayData.summary.netMovement || 0}</p>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )}

                {/* Chart */}
                {perDayData.chartData && perDayData.chartData.length > 0 && (
                  <Card>
                    <CardContent className="p-4">
                      <div className="h-72">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={perDayData.chartData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                            <YAxis />
                            <Tooltip formatter={(value: any) => `${value} units`} />
                            <Bar dataKey="StockIn" fill="#10b981" name="Stock In" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="StockOut" fill="#6366f1" name="Stock Out" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Data Table */}
                {perDayData.days && perDayData.days.length > 0 ? (
                  <Card>
                    <CardContent className="p-0">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Stock In</TableHead>
                            <TableHead>Stock Out</TableHead>
                            <TableHead>Net</TableHead>
                            <TableHead>Transactions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {perDayData.days.map((day: any) => (
                            <TableRow key={day.date}>
                              <TableCell className="font-medium">
                                {new Date(day.date + 'T00:00:00').toLocaleDateString('en-GB', {
                                  day: '2-digit', month: 'short', year: 'numeric',
                                })}
                              </TableCell>
                              <TableCell className="text-green-600 font-medium">{day.stockIn || 0}</TableCell>
                              <TableCell className="text-blue-600 font-medium">{day.stockOut || 0}</TableCell>
                              <TableCell>
                                <Badge variant={day.net >= 0 ? 'default' : 'destructive'} className={day.net >= 0 ? 'bg-green-100 text-green-700' : ''}>
                                  {day.net >= 0 ? '+' : ''}{day.net || 0}
                                </Badge>
                              </TableCell>
                              <TableCell>{day.txCount || 0}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                ) : (
                  <p className="text-center text-muted-foreground py-12">No data found for the selected filters</p>
                )}
              </div>
            ) : (
              <div className="text-center py-16">
                <CalendarDays size={48} className="mx-auto text-muted-foreground/40 mb-3" />
                <p className="text-muted-foreground">Select date range and click Generate to view per-day report</p>
              </div>
            )
          ) : reportData ? (
            <div className="space-y-6">
              {/* Summary Cards */}
              {reportData.summary && (
                <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
                  <Card>
                    <CardContent className="p-4 flex items-center gap-3">
                      <TrendingUp size={20} className="text-green-600" />
                      <div>
                        <p className="text-xs text-muted-foreground">Total Stock In</p>
                        <p className="text-xl font-bold">{reportData.summary.totalStockIn || 0}</p>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4 flex items-center gap-3">
                      <TrendingDown size={20} className="text-blue-600" />
                      <div>
                        <p className="text-xs text-muted-foreground">Total Stock Out</p>
                        <p className="text-xl font-bold">{reportData.summary.totalStockOut || 0}</p>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4 flex items-center gap-3">
                      <Package size={20} className="text-primary" />
                      <div>
                        <p className="text-xs text-muted-foreground">Net Movement</p>
                        <p className="text-xl font-bold">{reportData.summary.netMovement || 0}</p>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* Chart */}
              {reportData.chartData && reportData.chartData.length > 0 && (
                <Card>
                  <CardContent className="p-4">
                    <div className="h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        {filters.groupBy === 'company' ? (
                          <PieChart>
                            <Pie
                              data={reportData.chartData}
                              dataKey="totalOut"
                              nameKey="name"
                              cx="50%"
                              cy="50%"
                              outerRadius={100}
                              label={({ name, percent }) => `${name} (${((percent || 0) * 100).toFixed(0)}%)`}
                            >
                              {reportData.chartData.map((_: any, i: number) => (
                                <Cell key={i} fill={COLORS[i % COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip formatter={(value: any) => `${value} units`} />
                            <Legend />
                          </PieChart>
                        ) : (
                          <BarChart data={reportData.chartData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                            <YAxis />
                            <Tooltip formatter={(value: any) => `${value} units`} />
                            <Bar dataKey="totalIn" fill="#10b981" name="Stock In" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="totalOut" fill="#6366f1" name="Stock Out" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        )}
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Data Table */}
              {reportData.items && reportData.items.length > 0 && (
                <Card>
                  <CardContent className="p-0">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Name</TableHead>
                          {filters.groupBy === 'product' && <TableHead>SKU</TableHead>}
                          <TableHead>Stock In</TableHead>
                          <TableHead>Stock Out</TableHead>
                          <TableHead>Net</TableHead>
                          <TableHead>Current Stock</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {reportData.items.map((item: any, i: number) => (
                          <TableRow key={i}>
                            <TableCell className="font-medium">{item.name}</TableCell>
                            {filters.groupBy === 'product' && (
                              <TableCell className="font-mono text-sm">{item.sku || '-'}</TableCell>
                            )}
                            <TableCell className="text-green-600 font-medium">{item.totalIn || 0}</TableCell>
                            <TableCell className="text-blue-600 font-medium">{item.totalOut || 0}</TableCell>
                            <TableCell>
                              <Badge variant={item.net >= 0 ? 'default' : 'destructive'} className={item.net >= 0 ? 'bg-green-100 text-green-700' : ''}>
                                {item.net >= 0 ? '+' : ''}{item.net || 0}
                              </Badge>
                            </TableCell>
                            <TableCell>{item.currentStock ?? '-'}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              )}

              {(!reportData.items || reportData.items.length === 0) && (
                <p className="text-center text-muted-foreground py-12">No data found for the selected filters</p>
              )}
            </div>
          ) : (
            <div className="text-center py-16">
              <BarChart3 size={48} className="mx-auto text-muted-foreground/40 mb-3" />
              <p className="text-muted-foreground">Select filters and click Generate to view report</p>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
