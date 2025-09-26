import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Users,
  CreditCard,
  BarChart3,
  Receipt,
  Settings,
  Store,
  Menu,
  X,
  Truck,
  Banknote,
  Wallet,
  Shield,
  Printer,
  Tag,
  Split,
  Archive,
  FileText,
  Scan,
  PackageCheck,
  Webhook,
  UserCog,
} from "lucide-react";
import { cn } from "../../lib/utils";
import { Button } from "../ui/button";
import { ThemeToggle } from "../ui/theme-toggle";
import { useSidebarContext } from "../../hooks/useSidebarContext";
import { useAuth } from "../../hooks/useAuth";
import { PermissionWrapper, AdminWrapper } from "./RouteGuard";

// Definir elementos de navegación con permisos requeridos
const navigationGroups = [
  {
    title: "Principal",
    items: [
      { 
        name: "Dashboard", 
        href: "/", 
        icon: LayoutDashboard,
        // Dashboard siempre visible para usuarios autenticados
      },
    ]
  },
  {
    title: "Operaciones",
    items: [
      { 
        name: "Ventas", 
        href: "/ventas", 
        icon: ShoppingCart,
        permission: { resource: "sales", action: "read" }
      },
      { 
        name: "Productos", 
        href: "/productos", 
        icon: Package,
        permission: { resource: "products", action: "read" }
      },
      { 
        name: "Inventario Avanzado", 
        href: "/inventario-avanzado", 
        icon: Archive,
        permission: { resource: "inventory", action: "read" }
      },
      { 
        name: "Escáner Códigos", 
        href: "/escaner", 
        icon: Scan,
        permission: { resource: "products", action: "read" }
      },
      { 
        name: "Recepción", 
        href: "/recepcion", 
        icon: PackageCheck,
        permission: { resource: "inventory", action: "update" }
      },
      { 
        name: "Promociones", 
        href: "/promociones", 
        icon: Tag,
        permission: { resource: "sales", action: "manage" }
      },
    ]
  },
  {
    title: "Relaciones",
    items: [
      { 
        name: "Clientes", 
        href: "/clientes", 
        icon: Users,
        permission: { resource: "customers", action: "read" }
      },
      { 
        name: "Proveedores", 
        href: "/proveedores", 
        icon: Truck,
        permission: { resource: "inventory", action: "manage" }
      },
    ]
  },
  {
    title: "Finanzas",
    items: [
      { 
        name: "Créditos", 
        href: "/creditos", 
        icon: Banknote,
        permission: { resource: "sales", action: "manage" }
      },
      { 
        name: "Caja", 
        href: "/caja", 
        icon: Wallet,
        permission: { resource: "sales", action: "read" }
      },
      { 
        name: "Pagos", 
        href: "/pagos", 
        icon: CreditCard,
        permission: { resource: "sales", action: "read" }
      },
      { 
        name: "Demo Pagos", 
        href: "/demo-pagos", 
        icon: Split,
        permission: { resource: "sales", action: "create" }
      },
      { 
        name: "Pagos Reales", 
        href: "/pagos-reales", 
        icon: CreditCard,
        permission: { resource: "sales", action: "create" }
      },
    ]
  },
  {
    title: "Reportes",
    items: [
      { 
        name: "Reportes", 
        href: "/reportes", 
        icon: BarChart3,
        permission: { resource: "reports", action: "read" }
      },
      { 
        name: "Facturas", 
        href: "/facturas", 
        icon: Receipt,
        permission: { resource: "sales", action: "read" }
      },
      { 
        name: "Auditoría", 
        href: "/auditoria", 
        icon: Shield,
        permission: { resource: "audit", action: "read" }
      },
    ]
  },
  {
    title: "Sistema",
    items: [
      { 
        name: "Usuarios", 
        href: "/usuarios", 
        icon: UserCog,
        permission: { resource: "users", action: "read" }
      },
      { 
        name: "Hardware", 
        href: "/hardware", 
        icon: Printer,
        permission: { resource: "config", action: "read" }
      },
      { 
        name: "Impresoras", 
        href: "/impresoras", 
        icon: Printer,
        permission: { resource: "config", action: "manage" }
      },
      { 
        name: "Plantillas", 
        href: "/plantillas-recibo", 
        icon: FileText,
        permission: { resource: "config", action: "manage" }
      },
      { 
        name: "Webhooks", 
        href: "/webhooks", 
        icon: Webhook,
        adminOnly: true
      },
      { 
        name: "Configuración", 
        href: "/configuracion", 
        icon: Settings,
        permission: { resource: "config", action: "read" }
      },
    ]
  }
];

// Componente para elementos de navegación con permisos
interface NavItemProps {
  item: {
    name: string;
    href: string;
    icon: any;
    permission?: { resource: string; action: string };
    adminOnly?: boolean;
  };
  isActive: boolean;
  isCollapsed: boolean;
  onItemClick: () => void;
}

const NavItem: React.FC<NavItemProps> = ({ item, isActive, isCollapsed, onItemClick }) => {
  const Icon = item.icon;
  const { hasRole } = useAuth();

  const linkContent = (
    <NavLink
      to={item.href}
      className={cn(
        "flex items-center px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group",
        isActive
          ? "gradient-primary text-primary-foreground shadow-glow"
          : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
      )}
      onClick={onItemClick}
      title={isCollapsed ? item.name : undefined}
    >
      <Icon className={cn(
        "h-5 w-5 flex-shrink-0", 
        isCollapsed ? "" : "mr-3",
        isActive ? "" : "group-hover:text-foreground"
      )} />
      {!isCollapsed && (
        <span className="animate-slide-in-right truncate">{item.name}</span>
      )}
    </NavLink>
  );

  // Si es Super Administrador, mostrar siempre sin restricciones
  if (hasRole('Super Administrador')) {
    return linkContent;
  }

  // Si requiere ser admin
  if (item.adminOnly) {
    return (
      <AdminWrapper hideIfNotAdmin>
        {linkContent}
      </AdminWrapper>
    );
  }

  // Si requiere permisos específicos
  if (item.permission) {
    return (
      <PermissionWrapper 
        resource={item.permission.resource} 
        action={item.permission.action}
        hideIfNoPermission
      >
        {linkContent}
      </PermissionWrapper>
    );
  }

  // Si no requiere permisos especiales, mostrar siempre
  return linkContent;
};

export function Sidebar() {
  const location = useLocation();
  const { user, hasPermission, hasRole } = useAuth();
  const { isCollapsed, isMobileOpen, toggleCollapsed, toggleMobileOpen, closeMobileMenu } = useSidebarContext();

  const isActive = (path: string) => location.pathname === path;

  // Filtrar grupos que tienen al menos un elemento visible
  const visibleGroups = navigationGroups.map(group => ({
    ...group,
    items: group.items.filter(item => {
      // Si no hay usuario autenticado, no mostrar nada
      if (!user) return false;
      
      // Si es Super Administrador, mostrar TODAS las opciones
      if (hasRole('Super Administrador')) return true;
      
      // Si es admin only y no es admin, no mostrar  
      if ((item as any).adminOnly && !hasRole('Administrador') && !hasRole('Super Administrador')) return false;
      
      // Si requiere permisos específicos, verificar
      if ((item as any).permission) {
        const { resource, action } = (item as any).permission;
        return hasPermission(`${resource}:${action}`);
      }
      
      return true;
    })
  })).filter(group => group.items.length > 0);

  return (
    <>
      {/* Mobile overlay */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm lg:hidden"
          onClick={closeMobileMenu}
        />
      )}

      {/* Mobile toggle button */}
      <Button
        variant="ghost"
        size="icon"
        className="fixed top-4 left-4 z-50 lg:hidden glass"
        onClick={toggleMobileOpen}
      >
        {isMobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </Button>

      {/* Sidebar */}
      <div
        className={cn(
          "fixed left-0 top-0 z-40 h-screen glass border-r transition-all duration-300 flex flex-col",
          isCollapsed ? "w-16" : "w-64",
          isMobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Header */}
        <div className="flex h-16 items-center justify-between px-4 border-b border-border/50 flex-shrink-0">
          {!isCollapsed && (
            <div className="flex items-center space-x-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg gradient-primary">
                <Store className="h-4 w-4 text-primary-foreground" />
              </div>
              <span className="font-bold text-lg bg-gradient-primary bg-clip-text text-transparent">
                NextPOS
              </span>
            </div>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="hidden lg:flex h-8 w-8"
            onClick={toggleCollapsed}
          >
            <Menu className="h-4 w-4" />
          </Button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 min-h-0 px-3 py-4 overflow-y-auto scrollbar-sidebar">
          <div className="space-y-1">
            {visibleGroups.map((group, groupIndex) => (
              <div key={group.title}>
                {/* Separador de categoría */}
                {!isCollapsed && (
                  <div className="px-3 py-2">
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      {group.title}
                    </h3>
                  </div>
                )}
                
                {/* Items del grupo */}
                <ul className={cn("space-y-1", !isCollapsed ? "mb-4" : "mb-2")}>
                  {group.items.map((item) => (
                    <li key={item.name}>
                      <NavItem
                        item={item}
                        isActive={isActive(item.href)}
                        isCollapsed={isCollapsed}
                        onItemClick={closeMobileMenu}
                      />
                    </li>
                  ))}
                </ul>
                
                {/* Línea separadora entre grupos (solo en modo expandido) */}
                {!isCollapsed && groupIndex < visibleGroups.length - 1 && (
                  <div className="mx-3 my-2">
                    <div className="h-px bg-border/30"></div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-border/50 flex-shrink-0">
          <div className="flex items-center justify-between mb-3">
            <ThemeToggle 
              size="sm" 
              className={cn(
                "transition-all duration-300",
                isCollapsed ? "mx-auto" : ""
              )}
            />
            {!isCollapsed && (
              <span className="text-xs text-muted-foreground">Tema</span>
            )}
          </div>
          {!isCollapsed && user && (
            <div className="text-xs text-muted-foreground text-center">
              <p className="font-medium">NextPOS v2.0</p>
              <p>Usuario: {user.username}</p>
              <p className="text-xs opacity-75">{user.role.name}</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}