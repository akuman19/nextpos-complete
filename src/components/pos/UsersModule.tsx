/**
 * Módulo de Gestión de Usuarios - NextPOS
 * Permite crear, editar y administrar usuarios del sistema con sus roles y permisos
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import { Switch } from '../ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '../ui/dialog';
import { Alert, AlertDescription } from '../ui/alert';
import {
  Users,
  UserPlus,
  Edit,
  Trash2,
  Shield,
  Mail,
  Phone,
  Search,
  Filter,
  MoreVertical,
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
  AlertTriangle,
  Lock
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { collection, query, getDocs, addDoc, updateDoc, deleteDoc, doc, where, serverTimestamp } from 'firebase/firestore';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { auth, db } from '@/config/firebase';
import { useToast } from '@/hooks/use-toast';

interface User {
  id: string;
  uid: string;
  email: string;
  name: string;
  phone?: string;
  role: string;
  active: boolean;
  permissions: {
    [resource: string]: string[];
  };
  createdAt: any;
  updatedAt: any;
  lastLogin?: any;
}

interface Role {
  id: string;
  name: string;
  displayName: string;
  permissions: {
    [resource: string]: string[];
  };
}

const DEFAULT_ROLES: Role[] = [
  {
    id: 'super_admin',
    name: 'super_admin',
    displayName: 'Super Administrador',
    permissions: {
      dashboard: ['view', 'manage'],
      products: ['view', 'create', 'edit', 'delete', 'manage'],
      inventory: ['view', 'create', 'edit', 'delete', 'manage'],
      sales: ['view', 'create', 'edit', 'delete', 'manage'],
      customers: ['view', 'create', 'edit', 'delete', 'manage'],
      reports: ['view', 'create', 'edit', 'delete', 'manage'],
      users: ['view', 'create', 'edit', 'delete', 'manage'],
      settings: ['view', 'create', 'edit', 'delete', 'manage'],
      backup: ['view', 'create', 'edit', 'delete', 'manage']
    }
  },
  {
    id: 'admin',
    name: 'admin',
    displayName: 'Administrador',
    permissions: {
      dashboard: ['view', 'manage'],
      products: ['view', 'create', 'edit', 'delete'],
      inventory: ['view', 'create', 'edit', 'delete'],
      sales: ['view', 'create', 'edit', 'delete'],
      customers: ['view', 'create', 'edit', 'delete'],
      reports: ['view', 'create', 'edit'],
      users: ['view', 'create', 'edit'],
      settings: ['view', 'edit']
    }
  },
  {
    id: 'manager',
    name: 'manager',
    displayName: 'Gerente',
    permissions: {
      dashboard: ['view'],
      products: ['view', 'create', 'edit'],
      inventory: ['view', 'edit'],
      sales: ['view', 'create', 'edit'],
      customers: ['view', 'create', 'edit'],
      reports: ['view', 'create']
    }
  },
  {
    id: 'cashier',
    name: 'cashier',
    displayName: 'Cajero',
    permissions: {
      dashboard: ['view'],
      products: ['view'],
      sales: ['view', 'create'],
      customers: ['view', 'create']
    }
  },
  {
    id: 'inventory_clerk',
    name: 'inventory_clerk',
    displayName: 'Encargado de Inventario',
    permissions: {
      dashboard: ['view'],
      products: ['view', 'create', 'edit'],
      inventory: ['view', 'create', 'edit', 'manage']
    }
  },
  {
    id: 'viewer',
    name: 'viewer',
    displayName: 'Visualizador',
    permissions: {
      dashboard: ['view'],
      products: ['view'],
      inventory: ['view'],
      sales: ['view'],
      customers: ['view'],
      reports: ['view']
    }
  }
];

export default function UsersModule() {
  const { user: currentUser } = useAuth();
  const { toast } = useToast();
  
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  
  // Diálogo de crear/editar usuario
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
    phone: '',
    role: 'cashier',
    active: true
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isSaving, setSaving] = useState(false);

  const isElectron = typeof window !== 'undefined' && window.electronAPI;

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      
      if (isElectron) {
        // Cargar desde SQLite en Electron
        const usersData = await window.electronAPI.db.users.getAll();
        setUsers(usersData);
      } else {
        // Cargar desde Firebase en web
        const usersRef = collection(db, 'users');
        const snapshot = await getDocs(usersRef);
        
        const usersData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as User[];
        
        setUsers(usersData);
      }
    } catch (error) {
      console.error('Error cargando usuarios:', error);
      toast({
        title: '❌ Error',
        description: 'No se pudieron cargar los usuarios',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateUser = async () => {
    try {
      setSaving(true);

      // Validaciones
      if (!formData.email || !formData.password || !formData.name) {
        toast({
          title: '⚠️ Campos requeridos',
          description: 'Email, contraseña y nombre son obligatorios',
          variant: 'destructive'
        });
        return;
      }

      if (formData.password.length < 6) {
        toast({
          title: '⚠️ Contraseña débil',
          description: 'La contraseña debe tener al menos 6 caracteres',
          variant: 'destructive'
        });
        return;
      }

      // Obtener permisos del rol seleccionado
      const roleData = DEFAULT_ROLES.find(r => r.name === formData.role);
      const permissions = roleData?.permissions || {};

      if (isElectron) {
        // Crear usuario en Electron (SQLite)
        const userId = `user_${Date.now()}`;
        const uid = `uid_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

        await window.electronAPI.db.users.save({
          id: userId,
          uid: uid,
          email: formData.email,
          password: formData.password, // Se hasheará automáticamente en database.cjs
          name: formData.name,
          phone: formData.phone || '',
          role: formData.role,
          permissions: permissions,
          active: formData.active,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          createdBy: currentUser?.firebaseUid || currentUser?.id || 'system'
        });

        toast({
          title: '✅ Usuario creado',
          description: `Usuario ${formData.name} creado exitosamente (Electron)`
        });
      } else {
        // Crear usuario en Firebase Auth
        const userCredential = await createUserWithEmailAndPassword(
          auth,
          formData.email,
          formData.password
        );

        const newUser = userCredential.user;

        // Actualizar perfil
        await updateProfile(newUser, {
          displayName: formData.name
        });

        // Crear documento en Firestore
        await addDoc(collection(db, 'users'), {
          uid: newUser.uid,
          email: formData.email,
          name: formData.name,
          phone: formData.phone || '',
          role: formData.role,
          permissions: permissions,
          active: formData.active,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          createdBy: currentUser?.firebaseUid || currentUser?.id || 'system'
        });

        toast({
          title: '✅ Usuario creado',
          description: `Usuario ${formData.name} creado exitosamente`
        });
      }

      setIsDialogOpen(false);
      resetForm();
      loadUsers();
    } catch (error: any) {
      console.error('Error creando usuario:', error);
      
      let errorMessage = 'Error al crear usuario';
      if (error.code === 'auth/email-already-in-use') {
        errorMessage = 'Este email ya está registrado';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Email inválido';
      } else if (error.code === 'auth/weak-password') {
        errorMessage = 'Contraseña muy débil';
      }
      
      toast({
        title: '❌ Error',
        description: errorMessage,
        variant: 'destructive'
      });
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateUser = async () => {
    if (!editingUser) return;

    try {
      setSaving(true);

      // Obtener permisos del rol
      const roleData = DEFAULT_ROLES.find(r => r.name === formData.role);
      const permissions = roleData?.permissions || {};

      if (isElectron) {
        // Actualizar en SQLite
        await window.electronAPI.db.users.update(editingUser.id, {
          name: formData.name,
          phone: formData.phone || '',
          role: formData.role,
          permissions: permissions,
          active: formData.active
        });
      } else {
        // Actualizar en Firestore
        const userRef = doc(db, 'users', editingUser.id);
        await updateDoc(userRef, {
          name: formData.name,
          phone: formData.phone || '',
          role: formData.role,
          permissions: permissions,
          active: formData.active,
          updatedAt: serverTimestamp()
        });
      }

      toast({
        title: '✅ Usuario actualizado',
        description: `Usuario ${formData.name} actualizado exitosamente`
      });

      setIsDialogOpen(false);
      setEditingUser(null);
      resetForm();
      loadUsers();
    } catch (error) {
      console.error('Error actualizando usuario:', error);
      toast({
        title: '❌ Error',
        description: 'No se pudo actualizar el usuario',
        variant: 'destructive'
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteUser = async (user: User) => {
    if (!confirm(`¿Estás seguro de eliminar al usuario ${user.name || 'este usuario'}?`)) {
      return;
    }

    try {
      if (isElectron) {
        // Eliminar de SQLite
        await window.electronAPI.db.users.delete(user.id);
      } else {
        // Eliminar de Firestore
        const userRef = doc(db, 'users', user.id);
        await deleteDoc(userRef);
      }

      toast({
        title: '✅ Usuario eliminado',
        description: `Usuario ${user.name || 'eliminado'} eliminado exitosamente`
      });

      loadUsers();
    } catch (error) {
      console.error('Error eliminando usuario:', error);
      toast({
        title: '❌ Error',
        description: 'No se pudo eliminar el usuario',
        variant: 'destructive'
      });
    }
  };

  const handleToggleStatus = async (user: User) => {
    try {
      if (isElectron) {
        // Actualizar en SQLite
        await window.electronAPI.db.users.update(user.id, {
          active: !user.active
        });
      } else {
        // Actualizar en Firestore
        const userRef = doc(db, 'users', user.id);
        await updateDoc(userRef, {
          active: !user.active,
          updatedAt: serverTimestamp()
        });
      }

      toast({
        title: '✅ Estado actualizado',
        description: `Usuario ${user.active ? 'desactivado' : 'activado'}`
      });

      loadUsers();
    } catch (error) {
      console.error('Error actualizando estado:', error);
      toast({
        title: '❌ Error',
        description: 'No se pudo actualizar el estado',
        variant: 'destructive'
      });
    }
  };

  const openEditDialog = (user: User) => {
    setEditingUser(user);
    setFormData({
      email: user.email,
      password: '',
      name: user.name,
      phone: user.phone || '',
      role: user.role,
      active: user.active
    });
    setIsDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      email: '',
      password: '',
      name: '',
      phone: '',
      role: 'cashier',
      active: true
    });
    setEditingUser(null);
  };

  const getRoleBadgeColor = (role: string) => {
    const colors: { [key: string]: string } = {
      super_admin: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
      admin: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
      manager: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
      cashier: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
      inventory_clerk: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
      viewer: 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
    };
    return colors[role] || 'bg-gray-100 text-gray-800';
  };

  const getRoleDisplayName = (role: string) => {
    const roleData = DEFAULT_ROLES.find(r => r.name === role);
    return roleData?.displayName || role;
  };

  // Filtrar usuarios
  const filteredUsers = users.filter(user => {
    const matchesSearch = 
      (user.name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (user.email?.toLowerCase() || '').includes(searchTerm.toLowerCase());
    
    const matchesRole = filterRole === 'all' || user.role === filterRole;
    const matchesStatus = 
      filterStatus === 'all' || 
      (filterStatus === 'active' && user.active) ||
      (filterStatus === 'inactive' && !user.active);
    
    return matchesSearch && matchesRole && matchesStatus;
  });

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Users className="w-8 h-8" />
            Gestión de Usuarios
          </h2>
          <p className="text-muted-foreground mt-1">
            Administra usuarios, roles y permisos del sistema
          </p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button size="lg" onClick={resetForm}>
              <UserPlus className="w-4 h-4 mr-2" />
              Nuevo Usuario
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {editingUser ? 'Editar Usuario' : 'Crear Nuevo Usuario'}
              </DialogTitle>
              <DialogDescription>
                {editingUser 
                  ? 'Modifica la información del usuario' 
                  : 'Completa los datos para crear un nuevo usuario'}
              </DialogDescription>
            </DialogHeader>
            
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Nombre Completo *</Label>
                <Input
                  id="name"
                  placeholder="Juan Pérez"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="usuario@ejemplo.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  disabled={!!editingUser}
                />
              </div>

              {!editingUser && (
                <div className="grid gap-2">
                  <Label htmlFor="password">Contraseña *</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Mínimo 6 caracteres"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}

              <div className="grid gap-2">
                <Label htmlFor="phone">Teléfono</Label>
                <Input
                  id="phone"
                  placeholder="+57 300 123 4567"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="role">Rol *</Label>
                <Select
                  value={formData.role}
                  onValueChange={(value) => setFormData({ ...formData, role: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DEFAULT_ROLES.map((role) => (
                      <SelectItem key={role.id} value={role.name}>
                        <div className="flex items-center gap-2">
                          <Shield className="w-4 h-4" />
                          {role.displayName}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div className="space-y-0.5">
                  <Label>Estado del Usuario</Label>
                  <p className="text-sm text-muted-foreground">
                    {formData.active ? 'Usuario activo' : 'Usuario inactivo'}
                  </p>
                </div>
                <Switch
                  checked={formData.active}
                  onCheckedChange={(checked) => setFormData({ ...formData, active: checked })}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setIsDialogOpen(false);
                  resetForm();
                }}
              >
                Cancelar
              </Button>
              <Button
                onClick={editingUser ? handleUpdateUser : handleCreateUser}
                disabled={isSaving}
              >
                {isSaving ? 'Guardando...' : (editingUser ? 'Actualizar' : 'Crear Usuario')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filtros y búsqueda */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por nombre o email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            
            <Select value={filterRole} onValueChange={setFilterRole}>
              <SelectTrigger className="w-full md:w-[200px]">
                <SelectValue placeholder="Todos los roles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los roles</SelectItem>
                {DEFAULT_ROLES.map((role) => (
                  <SelectItem key={role.id} value={role.name}>
                    {role.displayName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-full md:w-[180px]">
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="active">Activos</SelectItem>
                <SelectItem value="inactive">Inactivos</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Tabla de usuarios */}
      <Card>
        <CardHeader>
          <CardTitle>Usuarios Registrados</CardTitle>
          <CardDescription>
            Total: {filteredUsers.length} usuario(s)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Cargando usuarios...</p>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="text-center py-8">
              <Users className="w-12 h-12 mx-auto text-muted-foreground mb-2" />
              <p className="text-muted-foreground">No se encontraron usuarios</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredUsers.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                      <Users className="w-6 h-6 text-primary" />
                    </div>
                    
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-semibold">{user.name || 'Sin nombre'}</h4>
                        <Badge className={getRoleBadgeColor(user.role || 'viewer')}>
                          {getRoleDisplayName(user.role || 'viewer')}
                        </Badge>
                        {user.active ? (
                          <Badge variant="outline" className="text-green-600">
                            <CheckCircle2 className="w-3 h-3 mr-1" />
                            Activo
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-red-600">
                            <XCircle className="w-3 h-3 mr-1" />
                            Inactivo
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Mail className="w-3 h-3" />
                          {user.email || 'Sin email'}
                        </span>
                        {user.phone && (
                          <span className="flex items-center gap-1">
                            <Phone className="w-3 h-3" />
                            {user.phone}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleToggleStatus(user)}
                    >
                      {user.active ? (
                        <>
                          <XCircle className="w-4 h-4 mr-1" />
                          Desactivar
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4 mr-1" />
                          Activar
                        </>
                      )}
                    </Button>
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditDialog(user)}
                    >
                      <Edit className="w-4 h-4 mr-1" />
                      Editar
                    </Button>
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteUser(user)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4 mr-1" />
                      Eliminar
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Info de roles */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5" />
            Roles y Permisos
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {DEFAULT_ROLES.map((role) => (
              <Card key={role.id}>
                <CardHeader>
                  <CardTitle className="text-lg">{role.displayName}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-sm text-muted-foreground space-y-1">
                    {Object.entries(role.permissions).map(([resource, actions]) => (
                      <div key={resource}>
                        <strong className="capitalize">{resource}:</strong> {actions.join(', ')}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
