import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Sidebar } from "./Sidebar";
import { SidebarProvider, useSidebarContext } from "../../hooks/useSidebarContext";
import { AuthProvider, useAuth } from "../../hooks/useAuth";
import ProtectedRoute from "./ProtectedRoute";
import { Button } from "../ui/button";
import { Avatar, AvatarFallback } from "../ui/avatar";
import { Badge } from "../ui/badge";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from "../ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { 
  LogOut, 
  Settings, 
  User, 
  Shield,
  Clock,
  Bell
} from 'lucide-react';

interface POSLayoutProps {
  children: React.ReactNode;
}

// Componente de barra superior
const TopBar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      window.location.reload();
    } catch (error) {
      console.error('Error during logout:', error);
    }
  };

  const handleProfileClick = () => {
    navigate('/perfil');
  };

  const handleSettingsClick = () => {
    navigate('/configuracion');
  };

  if (!user) return null;

  const userInitials = `${user.firstName[0]}${user.lastName[0]}`;
  const lastLoginText = user.lastLogin 
    ? (user.lastLogin instanceof Date 
        ? user.lastLogin.toLocaleDateString() 
        : user.lastLogin.toDate().toLocaleDateString())
    : 'Primera sesión';

  return (
    <div className="h-16 border-b bg-background border-border flex items-center justify-between px-6">
      <div className="flex items-center space-x-4">
        <h1 className="text-xl font-semibold text-foreground">NextPOS</h1>
        <Badge variant="outline" className="text-xs">
          v2.0.0
        </Badge>
      </div>

      <div className="flex items-center space-x-4">
        {/* Notificaciones */}
        <Button variant="ghost" size="sm">
          <Bell className="h-4 w-4" />
        </Button>

        {/* Usuario */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="flex items-center space-x-2 h-auto p-2">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="text-xs">
                  {userInitials}
                </AvatarFallback>
              </Avatar>
              <div className="text-left">
                <p className="text-sm font-medium">
                  {user.firstName} {user.lastName}
                </p>
                <p className="text-xs text-muted-foreground">
                  {user.role.name}
                </p>
              </div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>Mi Cuenta</DropdownMenuLabel>
            <DropdownMenuSeparator />
            
            <div className="px-2 py-1.5">
              <p className="text-sm font-medium">{user.username}</p>
              <p className="text-xs text-muted-foreground">{user.email}</p>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant={user.role.id === 'admin' ? 'default' : 'secondary'} className="text-xs">
                  <Shield className="h-3 w-3 mr-1" />
                  {user.role.name}
                </Badge>
                <Badge variant="outline" className="text-xs">
                  <Clock className="h-3 w-3 mr-1" />
                  {lastLoginText}
                </Badge>
              </div>
            </div>
            
            <DropdownMenuSeparator />
            
            <DropdownMenuItem onClick={handleProfileClick}>
              <User className="mr-2 h-4 w-4" />
              <span>Perfil</span>
            </DropdownMenuItem>
            
            <DropdownMenuItem onClick={handleSettingsClick}>
              <Settings className="mr-2 h-4 w-4" />
              <span>Configuración</span>
            </DropdownMenuItem>
            
            <DropdownMenuSeparator />
            
            <DropdownMenuItem 
              onClick={handleLogout}
              className="text-red-600 focus:text-red-600"
            >
              <LogOut className="mr-2 h-4 w-4" />
              <span>Cerrar Sesión</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
};

function POSLayoutContent({ children }: POSLayoutProps) {
  const { isCollapsed } = useSidebarContext();

  return (
    <ProtectedRoute requireAuth={true}>
      <div className="flex min-h-screen w-full bg-background">
        <Sidebar />
        <div className={cn(
          "flex-1 min-h-screen transition-all duration-300 flex flex-col",
          isCollapsed ? "lg:ml-16" : "lg:ml-64"
        )}>
          <TopBar />
          <main className="flex-1 overflow-auto">
            {children}
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
}

export function POSLayout({ children }: POSLayoutProps) {
  return (
    <AuthProvider>
      <SidebarProvider>
        <POSLayoutContent>{children}</POSLayoutContent>
      </SidebarProvider>
    </AuthProvider>
  );
}