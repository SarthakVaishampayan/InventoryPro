'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { api } from '@/lib/api';
import { Save, Building2, Bell, Shield, Palette, Eye, EyeOff, Users, Plus, Edit2, Trash2, Key, Loader2, Menu } from 'lucide-react';
import { toast } from 'react-hot-toast';

interface BusinessSettings {
  name: string;
  email: string;
  phone: string;
  address: string;
  currency: string;
  timezone: string;
  dateFormat: string;
  lowStockThreshold: number;
  enableAutoStockAlerts: boolean;
  enableMfa: boolean;
  sessionTimeout: number;
  theme: 'light' | 'dark' | 'system';
}

const NAV_ITEMS_CONFIG = [
  { href: '/dashboard', label: 'Dashboard', icon: 'LayoutDashboard' },
  { href: '/products', label: 'All Items', icon: 'Package' },
  { href: '/stock-receiving', label: 'Stock Receiving', icon: 'TrendingUp' },
  { href: '/sales', label: 'Sales', icon: 'ShoppingCart' },
  { href: '/inventory', label: 'Transaction History', icon: 'ArrowRightLeft' },
  { href: '/companies', label: 'Companies', icon: 'Building2' },
  { href: '/reports', label: 'Reports', icon: 'BarChart3' },
  { href: '/audit', label: 'Audit Logs', icon: 'ScrollText' },
  { href: '/settings', label: 'Settings', icon: 'Settings' },
];

const SIDEBAR_STORAGE_KEY = 'sidebarHiddenItems';

function NavigationSettings() {
  const [hiddenItems, setHiddenItems] = useState<Set<string>>(new Set());

  useEffect(() => {
    try {
      const stored = localStorage.getItem(SIDEBAR_STORAGE_KEY);
      setHiddenItems(new Set<string>(stored ? JSON.parse(stored) : []));
    } catch { setHiddenItems(new Set()); }
  }, []);

  const toggleItem = (href: string) => {
    const next = new Set(hiddenItems);
    if (next.has(href)) {
      next.delete(href);
    } else {
      next.add(href);
    }
    setHiddenItems(next);
    localStorage.setItem(SIDEBAR_STORAGE_KEY, JSON.stringify([...next]));
    // Notify sidebar of the change
    window.dispatchEvent(new Event('storage'));
  };

  const visibleCount = NAV_ITEMS_CONFIG.length - hiddenItems.size;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Sidebar Navigation</CardTitle>
            <CardDescription>
              Toggle pages on/off to show or hide them from the sidebar
            </CardDescription>
          </div>
          <Badge variant="secondary" className="text-sm">
            {visibleCount} / {NAV_ITEMS_CONFIG.length} visible
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="divide-y">
          {NAV_ITEMS_CONFIG.map((item) => {
            const hidden = hiddenItems.has(item.href);
            return (
              <div key={item.href} className="flex items-center justify-between py-3">
                <div className="flex items-center gap-3">
                  <div className={cn(
                    'w-8 h-8 rounded-lg flex items-center justify-center text-sm transition-colors',
                    hidden
                      ? 'bg-muted text-muted-foreground/40'
                      : 'bg-primary/10 text-primary'
                  )}>
                    <Eye size={14} />
                  </div>
                  <div>
                    <p className={cn('text-sm font-medium', hidden && 'text-muted-foreground/50 line-through')}>
                      {item.label}
                    </p>
                    <p className="text-xs text-muted-foreground">{item.href}</p>
                  </div>
                </div>
                <Switch
                  checked={!hidden}
                  onCheckedChange={() => toggleItem(item.href)}
                />
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

function StaffManagement() {
  const [staff, setStaff] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [resetPasswordId, setResetPasswordId] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [formData, setFormData] = useState({ name: '', email: '', password: '', roleId: '', phone: '' });

  const fetchStaff = async () => {
    setLoading(true);
    try {
      const [usersRes, rolesRes] = await Promise.all([
        api.get('/users', { limit: 100 }),
        api.get('/roles'),
      ]);
      setStaff(usersRes.data);
      setRoles(rolesRes.data);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetchStaff(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/users/${editing._id}`, { name: formData.name, phone: formData.phone, roleId: formData.roleId });
        toast.success('Staff updated');
      } else {
        await api.post('/users', formData);
        toast.success('Staff account created');
      }
      setShowDialog(false); setEditing(null);
      setFormData({ name: '', email: '', password: '', roleId: '', phone: '' });
      fetchStaff();
    } catch (error: any) { toast.error(error.message); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Remove this staff member?')) return;
    try { await api.delete(`/users/${id}`); toast.success('Staff removed'); fetchStaff(); }
    catch (error: any) { toast.error(error.message); }
  };

  const handleResetPassword = async (id: string) => {
    try {
      await api.post(`/users/${id}/reset-password`, { newPassword });
      toast.success('Password reset');
      setResetPasswordId(null);
      setNewPassword('');
    } catch (error: any) { toast.error(error.message); }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Staff Management</CardTitle>
            <CardDescription>Create and manage staff accounts for your business</CardDescription>
          </div>
          <Button onClick={() => { setEditing(null); setFormData({ name: '', email: '', password: '', roleId: roles[0]?._id || '', phone: '' }); setShowDialog(true); }}>
            <Plus size={18} className="mr-2" /> Add Staff
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center py-8"><Loader2 className="animate-spin h-6 w-6 text-primary" /></div>
        ) : staff.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Users size={40} className="mx-auto mb-3" />
            <p>No staff members yet. Add your first staff account.</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow><TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>Role</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {staff.map((u: any) => (
                <TableRow key={u._id}>
                  <TableCell className="font-medium">{u.name}</TableCell>
                  <TableCell>{u.email}</TableCell>
                  <TableCell><Badge variant="secondary">{u.roleName || u.role}</Badge></TableCell>
                  <TableCell><Badge variant={u.status === 'active' ? 'default' : 'secondary'}>{u.status}</Badge></TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setResetPasswordId(u._id)} title="Reset Password"><Key size={14} /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditing(u); setFormData({ name: u.name, email: u.email, password: '', roleId: u.roleId, phone: u.phone || '' }); setShowDialog(true); }}><Edit2 size={14} /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(u._id)}><Trash2 size={14} /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? 'Edit Staff' : 'Add Staff'}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="grid gap-4 py-4">
              <div className="space-y-2"><Label>Full Name</Label><Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required placeholder="John Doe" /></div>
              <div className="space-y-2"><Label>Email</Label><Input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} required placeholder="staff@example.com" disabled={!!editing} /></div>
              {!editing && <div className="space-y-2"><Label>Password</Label><Input type="password" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} required placeholder="Temporary password" /></div>}
              <div className="space-y-2"><Label>Phone</Label><Input value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} placeholder="Optional" /></div>
              <div className="space-y-2">
                <Label>Role</Label>
                <Select value={formData.roleId} onValueChange={(v) => setFormData({ ...formData, roleId: v || '' })}>
                  <SelectTrigger><SelectValue placeholder="Select role" /></SelectTrigger>
                  <SelectContent>
                    {roles.map((r: any) => <SelectItem key={r._id} value={r._id}>{r.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter><Button type="submit">{editing ? 'Update' : 'Create'} Staff</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!resetPasswordId} onOpenChange={() => setResetPasswordId(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Reset Password</DialogTitle></DialogHeader>
          <div className="py-4 space-y-4">
            <div className="space-y-2"><Label>New Password</Label><Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required placeholder="New password" /></div>
            <Button onClick={() => resetPasswordId && handleResetPassword(resetPasswordId)}>Reset Password</Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<BusinessSettings>({
    name: '',
    email: '',
    phone: '',
    address: '',
    currency: 'USD',
    timezone: 'UTC',
    dateFormat: 'MM/DD/YYYY',
    lowStockThreshold: 10,
    enableAutoStockAlerts: true,
    enableMfa: false,
    sessionTimeout: 60,
    theme: 'system',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const response = await api.get('/business/settings');
      if (response.data) {
        setSettings(prev => ({ ...prev, ...response.data }));
      }
    } catch {
      // Settings not configured yet - use defaults
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put('/business/settings', settings);
      toast.success('Settings saved successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">Manage your business settings and preferences</p>
      </div>

      <Tabs defaultValue="general" className="space-y-6">
        <TabsList>
          <TabsTrigger value="general" className="flex items-center gap-2">
            <Building2 size={16} /> General
          </TabsTrigger>
          <TabsTrigger value="notifications" className="flex items-center gap-2">
            <Bell size={16} /> Notifications
          </TabsTrigger>
          <TabsTrigger value="security" className="flex items-center gap-2">
            <Shield size={16} /> Security
          </TabsTrigger>
          <TabsTrigger value="appearance" className="flex items-center gap-2">
            <Palette size={16} /> Appearance
          </TabsTrigger>
          <TabsTrigger value="staff" className="flex items-center gap-2">
            <Users size={16} /> Staff
          </TabsTrigger>
          <TabsTrigger value="navigation" className="flex items-center gap-2">
            <Menu size={16} /> Navigation
          </TabsTrigger>
        </TabsList>

        {/* General Settings */}
        <TabsContent value="general" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Business Information</CardTitle>
              <CardDescription>Update your business details and preferences</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="businessName">Business Name</Label>
                  <Input id="businessName" value={settings.name} onChange={e => setSettings({ ...settings, name: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="businessEmail">Business Email</Label>
                  <Input id="businessEmail" type="email" value={settings.email} onChange={e => setSettings({ ...settings, email: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="businessPhone">Phone</Label>
                  <Input id="businessPhone" value={settings.phone} onChange={e => setSettings({ ...settings, phone: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="currency">Currency</Label>
                  <Input id="currency" value={settings.currency} onChange={e => setSettings({ ...settings, currency: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="timezone">Timezone</Label>
                  <Input id="timezone" value={settings.timezone} onChange={e => setSettings({ ...settings, timezone: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="dateFormat">Date Format</Label>
                  <Input id="dateFormat" value={settings.dateFormat} onChange={e => setSettings({ ...settings, dateFormat: e.target.value })} />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="businessAddress">Address</Label>
                <Input id="businessAddress" value={settings.address} onChange={e => setSettings({ ...settings, address: e.target.value })} />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notification Settings */}
        <TabsContent value="notifications" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Notification Preferences</CardTitle>
              <CardDescription>Configure how you receive alerts and notifications</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base">Low Stock Alerts</Label>
                  <p className="text-sm text-muted-foreground">
                    Receive alerts when inventory falls below threshold
                  </p>
                </div>
                <Switch
                  checked={settings.enableAutoStockAlerts}
                  onCheckedChange={v => setSettings({ ...settings, enableAutoStockAlerts: v })}
                />
              </div>
              <Separator />
              <div className="space-y-2">
                <Label htmlFor="lowStockThreshold">Low Stock Threshold</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="lowStockThreshold"
                    type="number"
                    value={settings.lowStockThreshold}
                    onChange={e => setSettings({ ...settings, lowStockThreshold: parseInt(e.target.value) || 0 })}
                    className="w-32"
                  />
                  <span className="text-sm text-muted-foreground">units</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security Settings */}
        <TabsContent value="security" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Security Settings</CardTitle>
              <CardDescription>Manage security preferences and authentication</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base">Multi-Factor Authentication</Label>
                  <p className="text-sm text-muted-foreground">
                    Require MFA for all user logins
                  </p>
                </div>
                <Switch
                  checked={settings.enableMfa}
                  onCheckedChange={v => setSettings({ ...settings, enableMfa: v })}
                />
              </div>
              <Separator />
              <div className="space-y-2">
                <Label htmlFor="sessionTimeout">Session Timeout (minutes)</Label>
                <Input
                  id="sessionTimeout"
                  type="number"
                  value={settings.sessionTimeout}
                  onChange={e => setSettings({ ...settings, sessionTimeout: parseInt(e.target.value) || 60 })}
                  className="w-32"
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Appearance Settings */}
        <TabsContent value="appearance" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Appearance</CardTitle>
              <CardDescription>Customize the look and feel of your dashboard</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>Theme</Label>
                <div className="flex gap-3">
                  {(['light', 'dark', 'system'] as const).map((theme) => (
                    <Button
                      key={theme}
                      variant={settings.theme === theme ? 'default' : 'outline'}
                      onClick={() => setSettings({ ...settings, theme })}
                      className="capitalize"
                    >
                      {theme === 'light' && <Eye size={16} className="mr-2" />}
                      {theme === 'dark' && <EyeOff size={16} className="mr-2" />}
                      {theme === 'system' && <Palette size={16} className="mr-2" />}
                      {theme}
                    </Button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Staff Management */}
        <TabsContent value="staff" className="space-y-4">
          <StaffManagement />
        </TabsContent>

        {/* Navigation Visibility */}
        <TabsContent value="navigation" className="space-y-4">
          <NavigationSettings />
        </TabsContent>
      </Tabs>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={saving} size="lg">
          <Save size={16} className="mr-2" />
          {saving ? 'Saving...' : 'Save All Settings'}
        </Button>
      </div>
    </div>
  );
}
