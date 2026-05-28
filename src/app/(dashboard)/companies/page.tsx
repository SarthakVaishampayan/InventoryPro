'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Plus, Search, Building2, Loader2, Package, Tags, ChevronRight, Edit2, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function CompaniesPage() {
  const router = useRouter();
  const [companies, setCompanies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showDialog, setShowDialog] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [formData, setFormData] = useState({ name: '', description: '', status: 'active' });

  const fetchCompanies = async () => {
    setLoading(true);
    try {
      const params: any = { limit: 100 };
      if (search) params.search = search;
      const response = await api.get('/companies', params);
      setCompanies(response.data);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetchCompanies(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/companies/${editing._id}`, formData);
        toast.success('Company updated');
      } else {
        await api.post('/companies', formData);
        toast.success('Company created');
      }
      setShowDialog(false);
      setEditing(null);
      setFormData({ name: '', description: '', status: 'active' });
      fetchCompanies();
    } catch (error: any) { toast.error(error.message); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this company and its categories?')) return;
    try {
      await api.delete(`/companies/${id}`);
      toast.success('Company deleted');
      fetchCompanies();
    } catch (error: any) { toast.error(error.message); }
  };

  const filtered = companies.filter((c) => 
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Companies</h1>
          <p className="text-muted-foreground">Manage brands — each company has its own categories and products</p>
        </div>
        <Button onClick={() => { setEditing(null); setFormData({ name: '', description: '', status: 'active' }); setShowDialog(true); }}>
          <Plus size={18} className="mr-2" /> Add Company
        </Button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
        <Input
          placeholder="Search companies..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10 max-w-md"
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="animate-spin h-8 w-8 text-primary" /></div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20">
          <Building2 size={64} className="mx-auto text-muted-foreground mb-4" />
          <h3 className="text-xl font-semibold mb-2">No companies yet</h3>
          <p className="text-muted-foreground mb-6">Create your first company to start organizing your products</p>
          <Button onClick={() => { setEditing(null); setFormData({ name: '', description: '', status: 'active' }); setShowDialog(true); }}>
            <Plus size={18} className="mr-2" /> Add Company
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((company) => (
            <Card
              key={company._id}
              className="group hover:shadow-lg hover:border-primary/50 transition-all duration-200 cursor-pointer"
              onClick={() => router.push(`/companies/${company._id}`)}
            >
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Building2 size={24} className="text-primary" />
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditing(company); setFormData({ name: company.name, description: company.description || '', status: company.status }); setShowDialog(true); }}>
                      <Edit2 size={14} />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(company._id)}>
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </div>
                <h3 className="text-lg font-semibold mb-1">{company.name}</h3>
                {company.description && (
                  <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{company.description}</p>
                )}
                <div className="flex items-center gap-3 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <Package size={14} />
                    <span>{company.productCount || 0} products</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Tags size={14} />
                    <span>{company.categoryCount || 0} categories</span>
                  </div>
                  <Badge variant={company.status === 'active' ? 'default' : 'secondary'} className="ml-auto">
                    {company.status}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? 'Edit Company' : 'Add Company'}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label>Company Name</Label>
                <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required placeholder="e.g. Apple, Samsung, Nike" />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Input value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="Brief description" />
              </div>
              {editing && (
                <div className="space-y-2">
                  <Label>Status</Label>
                  <div className="flex gap-2">
                    <Button type="button" variant={formData.status === 'active' ? 'default' : 'outline'} size="sm" onClick={() => setFormData({ ...formData, status: 'active' })}>Active</Button>
                    <Button type="button" variant={formData.status === 'inactive' ? 'default' : 'outline'} size="sm" onClick={() => setFormData({ ...formData, status: 'inactive' })}>Inactive</Button>
                  </div>
                </div>
              )}
              {!editing && (
                <div className="bg-muted/50 rounded-lg p-3 text-sm text-muted-foreground">
                  <p>A default <strong>"General"</strong> category will be created automatically.</p>
                </div>
              )}
            </div>
            <DialogFooter><Button type="submit">{editing ? 'Update' : 'Create Company'}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
