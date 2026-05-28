'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Package,
  Building2,
  Settings,
  ChevronLeft,
  ChevronRight,
  BarChart3,
  ScrollText,
  TrendingUp,
  ShoppingCart,
  ArrowRightLeft,
} from 'lucide-react';
import { useState, useEffect } from 'react';

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  permissions?: string[];
}

const SIDEBAR_STORAGE_KEY = 'sidebarHiddenItems';

function getHiddenItems(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const stored = localStorage.getItem(SIDEBAR_STORAGE_KEY);
    return new Set<string>(stored ? JSON.parse(stored) : []);
  } catch { return new Set(); }
}

const ALL_NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: <LayoutDashboard size={20} /> },
  { label: 'All Items', href: '/products', icon: <Package size={20} />, permissions: ['products.read'] },
  { label: 'Stock Receiving', href: '/stock-receiving', icon: <TrendingUp size={20} /> },
  { label: 'Sales', href: '/sales', icon: <ShoppingCart size={20} /> },
  { label: 'Transaction History', href: '/inventory', icon: <ArrowRightLeft size={20} /> },
  { label: 'Companies', href: '/companies', icon: <Building2 size={20} />, permissions: ['companies.read'] },
  { label: 'Reports', href: '/reports', icon: <BarChart3 size={20} /> },
  { label: 'Audit Logs', href: '/audit', icon: <ScrollText size={20} /> },
  { label: 'Settings', href: '/settings', icon: <Settings size={20} /> },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [user, setUser] = useState<Record<string, any>>({});
  const [hiddenItems, setHiddenItems] = useState<Set<string>>(new Set());

  useEffect(() => {
    try {
      const stored = localStorage.getItem('user');
      if (stored) setUser(JSON.parse(stored));
    } catch {}
  }, []);

  // Read hidden items from localStorage and listen for changes
  useEffect(() => {
    const updateHidden = () => setHiddenItems(getHiddenItems());
    updateHidden();
    window.addEventListener('storage', updateHidden);
    // Poll every 2s for changes from same-tab settings page
    const interval = setInterval(updateHidden, 2000);
    return () => {
      window.removeEventListener('storage', updateHidden);
      clearInterval(interval);
    };
  }, []);

  const permissions = (user.permissions as string[]) || [];
  const navigation = ALL_NAV_ITEMS.filter((item) => !hiddenItems.has(item.href));

  return (
    <aside
      className={cn(
        'h-screen bg-sidebar text-sidebar-foreground border-r border-sidebar-border flex flex-col transition-all duration-300',
        collapsed ? 'w-16' : 'w-64'
      )}
    >
      {/* Logo */}
      <div className={cn('px-4 py-5 border-b border-sidebar-border', collapsed && 'px-3')}>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm shrink-0">
            IP
          </div>
          {!collapsed && (
            <div>
              <h1 className="text-sm font-semibold leading-tight">Inventory Pro</h1>
              <p className="text-xs text-sidebar-foreground/60">Management System</p>
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        {navigation.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
          
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-200',
                isActive
                  ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium'
                  : 'text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50',
                collapsed && 'justify-center px-2'
              )}
              title={collapsed ? item.label : undefined}
            >
              <span className="shrink-0">{item.icon}</span>
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Collapse Toggle */}
      <div className="border-t border-sidebar-border p-2">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent/50 transition-all"
        >
          {collapsed ? <ChevronRight size={18} /> : <><ChevronLeft size={18} /> Collapse</>}
        </button>
      </div>
    </aside>
  );
}
