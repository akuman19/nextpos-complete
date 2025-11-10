import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "@/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger
} from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from "@/components/ui/alert-dialog";
import {
  Alert,
  AlertDescription,
  AlertTitle
} from "@/components/ui/alert";
import {
  Users,
  UserPlus,
  Shield,
  Lock,
  Unlock,
  Trash2,
  Edit3,
  Eye,
  EyeOff,
  Key,
  Mail,
  Settings,
  Activity,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  Monitor,
  Smartphone,
  Tablet
} from 'lucide-react';
import { authService } from '../../services/authService';
import { isDemoMode } from '../../config/demoConfig';
import { demoUsers } from '../../services/electronDemoService';
import { useToast } from '@/hooks/use-toast';
import type { User, Role, Permission, SessionInfo, RegisterData } from '../../types/auth';

export const AdvancedUserManagementModule: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [selectedUserSessions, setSelectedUserSessions] = useState<SessionInfo[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [showEditUser, setShowEditUser] = useState(false);
  const [showUserSessions, setShowUserSessions] = useState(false);
  const [showPasswordReset, setShowPasswordReset] = useState(false);
  const [activeTab, setActiveTab] = useState('users');
  const { toast } = useToast();

  // Estados para formularios
  const [newUser, setNewUser] = useState<RegisterData>({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    firstName: '',
    lastName: '',
    roleId: '',
    phoneNumber: ''
  });

  const [editUserData, setEditUserData] = useState<Partial<User>>({});
  const [resetEmail, setResetEmail] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      // En modo demo, usar datos de demostración
      if (isDemoMode()) {
        console.log('🎬 Modo demo - Cargando datos de demostración para gestión de usuarios');
        
        // Convertir usuarios demo al formato esperado
        const usersData: User[] = demoUsers.map(user => ({
          id: user.id,
          username: user.name,
          email: user.email,
          firstName: user.name.split(' ')[0] || '',
          lastName: user.name.split(' ').slice(1).join(' ') || '',
          role: {
            id: typeof user.role === 'string' ? user.role : user.role.id || 'cashier',
            name: typeof user.role === 'string' ? 'Super Administrador' : user.role.name || 'Cajero',
            description: typeof user.role === 'string' ? 'Acceso completo al sistema' : user.role.description || 'Ventas y atención',
            permissions: [
              { id: 'all', name: 'all', description: 'Todos los permisos', resource: 'all', action: 'all' }
            ],
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date()
          },
          isActive: user.isActive,
          createdAt: new Date(user.createdAt),
          updatedAt: new Date(user.updatedAt),
          emailVerified: true,
          phoneNumber: user.phone,
          firebaseUid: undefined,
          lastLogin: new Date()
        }));

        const rolesData: Role[] = [
          { 
            id: 'super_admin', 
            name: 'Super Administrador', 
            description: 'Acceso total al sistema', 
            permissions: [
              { id: 'all', name: 'all', description: 'Todos los permisos', resource: 'all', action: 'all' }
            ],
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date()
          },
          { 
            id: 'manager', 
            name: 'Gerente', 
            description: 'Operaciones y reportes', 
            permissions: [
              { id: 'products', name: 'Productos', description: 'Gestión de productos', resource: 'products', action: 'manage' },
              { id: 'sales', name: 'Ventas', description: 'Realizar ventas', resource: 'sales', action: 'manage' },
              { id: 'inventory', name: 'Inventario', description: 'Control de inventario', resource: 'inventory', action: 'manage' }
            ],
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date()
          },
          { 
            id: 'cashier', 
            name: 'Cajero', 
            description: 'Ventas y atención', 
            permissions: [
              { id: 'sales', name: 'Ventas', description: 'Realizar ventas', resource: 'sales', action: 'create' },
              { id: 'customers', name: 'Clientes', description: 'Gestión de clientes', resource: 'customers', action: 'read' }
            ],
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date()
          }
        ];

        const permissionsData: Permission[] = [
          { id: 'products', name: 'Productos', description: 'Gestión de productos', resource: 'products', action: 'manage' },
          { id: 'sales', name: 'Ventas', description: 'Realizar ventas', resource: 'sales', action: 'create' },
          { id: 'inventory', name: 'Inventario', description: 'Control de inventario', resource: 'inventory', action: 'manage' },
          { id: 'customers', name: 'Clientes', description: 'Gestión de clientes', resource: 'customers', action: 'read' },
          { id: 'reports', name: 'Reportes', description: 'Ver reportes', resource: 'reports', action: 'read' }
        ];

        const sessionsData: SessionInfo[] = [
          {
            id: 'demo-session-1',
            userId: 'admin-demo',
            firebaseUid: 'demo-uid',
            device: 'Desktop',
            browser: 'Electron App',
            ipAddress: 'localhost',
            location: 'Local',
            isActive: true,
            createdAt: new Date(),
            lastActivity: new Date(),
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 horas
          }
        ];

        setUsers(usersData);
        setRoles(rolesData);
        setPermissions(permissionsData);
        setSessions(sessionsData);
        return;
      }

      // Modo normal con Firebase
      const [usersData, rolesData, permissionsData, sessionsData] = await Promise.all([
        authService.getAllUsers(),
        authService.getAllRoles(),
        authService.getAllPermissions(),
        authService.getActiveSessions()
      ]);

      setUsers(usersData);
      setRoles(rolesData);
      setPermissions(permissionsData);
      setSessions(sessionsData);
    } catch (error: any) {
      console.warn('⚠️ Error cargando datos, usando modo fallback:', error);
      
      // Modo fallback con datos mínimos
      setUsers([]);
      setRoles([]);
      setPermissions([]);
      setSessions([]);
      
      toast({
        title: "Información",
        description: "Ejecutándose en modo demostración con datos limitados",
        variant: "default"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateUser = async () => {
    if (!newUser.username || !newUser.email || !newUser.password || !newUser.firstName || !newUser.lastName || !newUser.roleId) {
      toast({
        title: "Error",
        description: "Todos los campos obligatorios deben ser completados",
        variant: "destructive"
      });
      return;
    }

    if (newUser.password !== newUser.confirmPassword) {
      toast({
        title: "Error",
        description: "Las contraseñas no coinciden",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);
    try {
      await authService.register(newUser);
      await loadData();
      setShowCreateUser(false);
      setNewUser({
        username: '',
        email: '',
        password: '',
        confirmPassword: '',
        firstName: '',
        lastName: '',
        roleId: '',
        phoneNumber: ''
      });

      toast({
        title: "Éxito",
        description: "Usuario creado correctamente"
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Error creando usuario",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditUser = async () => {
    if (!selectedUser || !editUserData) return;

    setIsLoading(true);
    try {
      await authService.updateUser(selectedUser.id, editUserData);
      await loadData();
      setShowEditUser(false);
      setSelectedUser(null);
      setEditUserData({});

      toast({
        title: "Éxito",
        description: "Usuario actualizado correctamente"
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Error actualizando usuario",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleUserStatus = async (user: User) => {
    setIsLoading(true);
    try {
      if (user.isActive) {
        await authService.lockAccount(user.id, 'Desactivado por administrador');
      } else {
        await authService.unlockAccount(user.id);
      }
      await loadData();

      toast({
        title: "Éxito",
        description: `Usuario ${user.isActive ? 'desactivado' : 'activado'} correctamente`
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Error cambiando estado del usuario",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteUser = async (user: User) => {
    setIsLoading(true);
    try {
      await authService.deleteUserAccount(user.id);
      await loadData();

      toast({
        title: "Éxito",
        description: "Usuario eliminado correctamente"
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Error eliminando usuario",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!resetEmail) {
      toast({
        title: "Error",
        description: "Ingrese un email válido",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);
    try {
      await authService.requestPasswordReset(resetEmail);
      setShowPasswordReset(false);
      setResetEmail('');

      toast({
        title: "Éxito",
        description: "Email de recuperación enviado"
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Error enviando email de recuperación",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEndSession = async (sessionId: string) => {
    setIsLoading(true);
    try {
      await authService.endSpecificSession(sessionId);
      await loadUserSessions(selectedUser!);
      await loadData();

      toast({
        title: "Éxito",
        description: "Sesión finalizada correctamente"
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Error finalizando sesión",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const loadUserSessions = async (user: User) => {
    try {
      // En un escenario real, tendríamos un método específico para obtener sesiones de un usuario
      const allSessions = await authService.getActiveSessions();
      const userSessions = allSessions.filter(session => session.userId === user.id);
      setSelectedUserSessions(userSessions);
    } catch (error) {
      console.error('Error loading user sessions:', error);
    }
  };

  const openUserSessions = async (user: User) => {
    setSelectedUser(user);
    await loadUserSessions(user);
    setShowUserSessions(true);
  };

  const getDeviceIcon = (device: string) => {
    switch (device.toLowerCase()) {
      case 'mobile':
        return <Smartphone className="h-4 w-4" />;
      case 'tablet':
        return <Tablet className="h-4 w-4" />;
      default:
        return <Monitor className="h-4 w-4" />;
    }
  };

  const getStatusBadge = (user: User) => {
    if (!user.isActive) {
      return <Badge variant="destructive">Inactivo</Badge>;
    }
    if (!user.emailVerified) {
      return <Badge variant="secondary">Email no verificado</Badge>;
    }
    return <Badge variant="default">Activo</Badge>;
  };

  const formatDate = (date: Date | any) => {
    if (!date) return 'Nunca';
    const d = date instanceof Date ? date : date.toDate();
    return d.toLocaleString('es-ES');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold tracking-tight">Gestión Avanzada de Usuarios</h2>
        <div className="flex gap-2">
          <Dialog open={showPasswordReset} onOpenChange={setShowPasswordReset}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Key className="h-4 w-4 mr-2" />
                Recuperar Contraseña
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Recuperar Contraseña</DialogTitle>
                <DialogDescription>
                  Enviar email de recuperación de contraseña
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="resetEmail">Email</Label>
                  <Input
                    id="resetEmail"
                    type="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="usuario@ejemplo.com"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowPasswordReset(false)}>
                  Cancelar
                </Button>
                <Button onClick={handlePasswordReset} disabled={isLoading}>
                  Enviar Email
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog open={showCreateUser} onOpenChange={setShowCreateUser}>
            <DialogTrigger asChild>
              <Button>
                <UserPlus className="h-4 w-4 mr-2" />
                Nuevo Usuario
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Crear Nuevo Usuario</DialogTitle>
                <DialogDescription>
                  Complete los datos del nuevo usuario
                </DialogDescription>
              </DialogHeader>
              <ScrollArea className="max-h-96">
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="firstName">Nombre</Label>
                      <Input
                        id="firstName"
                        value={newUser.firstName}
                        onChange={(e) => setNewUser({ ...newUser, firstName: e.target.value })}
                        placeholder="Juan"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="lastName">Apellido</Label>
                      <Input
                        id="lastName"
                        value={newUser.lastName}
                        onChange={(e) => setNewUser({ ...newUser, lastName: e.target.value })}
                        placeholder="Pérez"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="username">Nombre de Usuario</Label>
                    <Input
                      id="username"
                      value={newUser.username}
                      onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                      placeholder="jperez"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={newUser.email}
                      onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                      placeholder="juan@ejemplo.com"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Teléfono (Opcional)</Label>
                    <Input
                      id="phone"
                      value={newUser.phoneNumber}
                      onChange={(e) => setNewUser({ ...newUser, phoneNumber: e.target.value })}
                      placeholder="+1234567890"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="role">Rol</Label>
                    <Select value={newUser.roleId} onValueChange={(value) => setNewUser({ ...newUser, roleId: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccionar rol" />
                      </SelectTrigger>
                      <SelectContent>
                        {roles.map((role) => (
                          <SelectItem key={role.id} value={role.id}>
                            {role.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password">Contraseña</Label>
                    <Input
                      id="password"
                      type="password"
                      value={newUser.password}
                      onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                      placeholder="••••••••"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword">Confirmar Contraseña</Label>
                    <Input
                      id="confirmPassword"
                      type="password"
                      value={newUser.confirmPassword}
                      onChange={(e) => setNewUser({ ...newUser, confirmPassword: e.target.value })}
                      placeholder="••••••••"
                    />
                  </div>
                </div>
              </ScrollArea>
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowCreateUser(false)}>
                  Cancelar
                </Button>
                <Button onClick={handleCreateUser} disabled={isLoading}>
                  Crear Usuario
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="users">Usuarios</TabsTrigger>
          <TabsTrigger value="roles">Roles</TabsTrigger>
          <TabsTrigger value="permissions">Permisos</TabsTrigger>
          <TabsTrigger value="sessions">Sesiones</TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Lista de Usuarios</CardTitle>
              <CardDescription>
                Gestión completa de usuarios del sistema con Firebase Auth
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {users.map((user) => (
                  <div key={user.id} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <p className="font-medium">{user.firstName} {user.lastName}</p>
                            {getStatusBadge(user)}
                            <Badge variant="outline">{user.role.name}</Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            @{user.username} • {user.email}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Último acceso: {formatDate(user.lastLogin)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openUserSessions(user)}
                        >
                          <Activity className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedUser(user);
                            setEditUserData({
                              firstName: user.firstName,
                              lastName: user.lastName,
                              phoneNumber: user.phoneNumber,
                              role: user.role
                            });
                            setShowEditUser(true);
                          }}
                        >
                          <Edit3 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleToggleUserStatus(user)}
                          disabled={isLoading}
                        >
                          {user.isActive ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="outline" size="sm">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>¿Eliminar usuario?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Esta acción no se puede deshacer. Se eliminará permanentemente el usuario
                                y todos sus datos asociados.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDeleteUser(user)}>
                                Eliminar
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="roles" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Roles del Sistema</CardTitle>
              <CardDescription>
                Gestión de roles y sus permisos asociados
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {roles.map((role) => (
                  <div key={role.id} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-medium">{role.name}</h3>
                          <Badge variant={role.isActive ? "default" : "secondary"}>
                            {role.isActive ? "Activo" : "Inactivo"}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          {role.description}
                        </p>
                        <p className="text-xs text-muted-foreground mt-2">
                          {role.permissions.length} permisos asignados
                        </p>
                      </div>
                      <Button variant="outline" size="sm">
                        <Edit3 className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="mt-3">
                      <div className="flex flex-wrap gap-1">
                        {role.permissions.slice(0, 5).map((permission) => (
                          <Badge key={permission.id} variant="outline" className="text-xs">
                            {permission.name}
                          </Badge>
                        ))}
                        {role.permissions.length > 5 && (
                          <Badge variant="outline" className="text-xs">
                            +{role.permissions.length - 5} más
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="permissions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Permisos del Sistema</CardTitle>
              <CardDescription>
                Lista completa de permisos disponibles granulares
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {permissions.map((permission) => (
                  <div key={permission.id} className="border rounded-lg p-3">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium text-sm">{permission.name}</h4>
                      <Badge variant="outline" className="text-xs">
                        {permission.resource}:{permission.action}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {permission.description}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sessions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Sesiones Activas</CardTitle>
              <CardDescription>
                Monitoreo en tiempo real de sesiones activas en el sistema
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {sessions.map((session) => (
                  <div key={session.id} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        {getDeviceIcon(session.device)}
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-medium">{session.browser} en {session.device}</p>
                            <Badge variant={session.isActive ? "default" : "secondary"}>
                              {session.isActive ? "Activa" : "Inactiva"}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            IP: {session.ipAddress} • Ubicación: {session.location || "Desconocida"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Iniciada: {formatDate(session.createdAt)} • 
                            Última actividad: {formatDate(session.lastActivity)}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEndSession(session.id)}
                        disabled={!session.isActive || isLoading}
                      >
                        <XCircle className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialog para editar usuario */}
      <Dialog open={showEditUser} onOpenChange={setShowEditUser}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Usuario</DialogTitle>
            <DialogDescription>
              Modificar información del usuario
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="editFirstName">Nombre</Label>
                <Input
                  id="editFirstName"
                  value={editUserData.firstName || ''}
                  onChange={(e) => setEditUserData({ ...editUserData, firstName: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="editLastName">Apellido</Label>
                <Input
                  id="editLastName"
                  value={editUserData.lastName || ''}
                  onChange={(e) => setEditUserData({ ...editUserData, lastName: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="editPhone">Teléfono</Label>
              <Input
                id="editPhone"
                value={editUserData.phoneNumber || ''}
                onChange={(e) => setEditUserData({ ...editUserData, phoneNumber: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="editRole">Rol</Label>
              <Select 
                value={editUserData.role?.id || ''} 
                onValueChange={(value) => {
                  const role = roles.find(r => r.id === value);
                  setEditUserData({ ...editUserData, role });
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar rol" />
                </SelectTrigger>
                <SelectContent>
                  {roles.map((role) => (
                    <SelectItem key={role.id} value={role.id}>
                      {role.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditUser(false)}>
              Cancelar
            </Button>
            <Button onClick={handleEditUser} disabled={isLoading}>
              Guardar Cambios
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog para sesiones de usuario */}
      <Dialog open={showUserSessions} onOpenChange={setShowUserSessions}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Sesiones de {selectedUser?.firstName} {selectedUser?.lastName}</DialogTitle>
            <DialogDescription>
              Sesiones activas del usuario
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {selectedUserSessions.length === 0 ? (
              <p className="text-center text-muted-foreground">No hay sesiones activas</p>
            ) : (
              selectedUserSessions.map((session) => (
                <div key={session.id} className="border rounded-lg p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      {getDeviceIcon(session.device)}
                      <div>
                        <p className="font-medium text-sm">{session.browser} en {session.device}</p>
                        <p className="text-xs text-muted-foreground">
                          {session.ipAddress} • {formatDate(session.lastActivity)}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEndSession(session.id)}
                      disabled={isLoading}
                    >
                      Finalizar
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      {isLoading && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-background p-6 rounded-lg">
            <div className="flex items-center space-x-4">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              <p>Procesando...</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};