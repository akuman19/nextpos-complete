/**
 * Componente de ejemplo: Panel de Estadísticas de Base de Datos SQLite
 * Muestra información en tiempo real de la base de datos local
 */

import { useElectronDB } from '@/hooks/useElectronDB';
import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { 
  Database, 
  HardDrive, 
  RefreshCw, 
  Download, 
  CheckCircle2, 
  AlertCircle,
  ShoppingCart,
  Package,
  Users,
  Clock
} from 'lucide-react';

export function DatabaseStatsPanel() {
  const { 
    isAvailable, 
    stats, 
    getStats, 
    getUnsyncedSales,
    backup,
    loading,
    error 
  } = useElectronDB();
  
  const { toast } = useToast();
  const [unsyncedSales, setUnsyncedSales] = useState<any[]>([]);
  const [syncing, setSyncing] = useState(false);

  // Cargar datos iniciales
  useEffect(() => {
    if (isAvailable) {
      loadData();
    }
  }, [isAvailable]);

  const loadData = async () => {
    await getStats();
    const sales = await getUnsyncedSales();
    setUnsyncedSales(sales);
  };

  const handleRefresh = async () => {
    await loadData();
    toast({
      title: '✅ Actualizado',
      description: 'Estadísticas actualizadas correctamente'
    });
  };

  const handleBackup = async () => {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupPath = `C:\\Backups\\quantum-pos-${timestamp}.db`;
      
      const success = await backup(backupPath);
      
      if (success) {
        toast({
          title: '✅ Backup Creado',
          description: `Respaldo guardado en: ${backupPath}`
        });
      } else {
        throw new Error('No se pudo crear el backup');
      }
    } catch (err: any) {
      toast({
        title: '❌ Error',
        description: err.message,
        variant: 'destructive'
      });
    }
  };

  const handleSyncSales = async () => {
    setSyncing(true);
    
    try {
      // Aquí integrarías con tu servicio de sincronización
      toast({
        title: '🔄 Sincronizando',
        description: `${unsyncedSales.length} ventas en proceso...`
      });
      
      // Simular sincronización (reemplazar con lógica real)
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      await loadData();
      
      toast({
        title: '✅ Sincronizado',
        description: 'Todas las ventas fueron sincronizadas'
      });
    } catch (err: any) {
      toast({
        title: '❌ Error al sincronizar',
        description: err.message,
        variant: 'destructive'
      });
    } finally {
      setSyncing(false);
    }
  };

  // No disponible en navegador web
  if (!isAvailable) {
    return (
      <Card className="border-dashed">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-yellow-500" />
            Base de Datos SQLite No Disponible
          </CardTitle>
          <CardDescription>
            Esta funcionalidad solo está disponible en la versión de escritorio (Electron)
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  // Error
  if (error) {
    return (
      <Card className="border-red-500">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-500">
            <AlertCircle className="h-5 w-5" />
            Error en Base de Datos
          </CardTitle>
          <CardDescription className="text-red-400">
            {error}
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header con acciones */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Database className="h-6 w-6 text-primary" />
          <h2 className="text-2xl font-bold">Base de Datos Local</h2>
          <Badge variant="outline" className="ml-2">
            <CheckCircle2 className="h-3 w-3 mr-1 text-green-500" />
            Conectado
          </Badge>
        </div>

        <div className="flex gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleRefresh}
            disabled={loading}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </Button>
          
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleBackup}
          >
            <Download className="h-4 w-4 mr-2" />
            Backup
          </Button>
        </div>
      </div>

      {/* Grid de estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Ventas */}
        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="flex items-center gap-2">
              <ShoppingCart className="h-4 w-4" />
              Total de Ventas
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {stats?.sales?.count || 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Registros en base de datos
            </p>
          </CardContent>
        </Card>

        {/* Productos */}
        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="flex items-center gap-2">
              <Package className="h-4 w-4" />
              Productos en Cache
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {stats?.products?.count || 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Disponibles offline
            </p>
          </CardContent>
        </Card>

        {/* Clientes */}
        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Clientes en Cache
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {stats?.customers?.count || 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Información local
            </p>
          </CardContent>
        </Card>

        {/* Tamaño */}
        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="flex items-center gap-2">
              <HardDrive className="h-4 w-4" />
              Tamaño de Base de Datos
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {stats?.dbSize?.mb || '0.00'} MB
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Espacio utilizado
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Sincronización pendiente */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Sincronización Pendiente
            </div>
            
            {unsyncedSales.length > 0 && (
              <Button
                size="sm"
                onClick={handleSyncSales}
                disabled={syncing}
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${syncing ? 'animate-spin' : ''}`} />
                {syncing ? 'Sincronizando...' : 'Sincronizar Ahora'}
              </Button>
            )}
          </CardTitle>
          <CardDescription>
            Operaciones que esperan ser enviadas a la nube
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Ventas sin sincronizar */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">
                  Ventas sin sincronizar
                </span>
                <Badge variant={unsyncedSales.length > 0 ? 'destructive' : 'secondary'}>
                  {stats?.unsyncedSales?.count || 0}
                </Badge>
              </div>
              
              {unsyncedSales.length > 0 && (
                <Progress 
                  value={100} 
                  className="h-2 bg-red-100 dark:bg-red-900"
                />
              )}
            </div>

            {/* Cola de sincronización */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">
                  Operaciones en cola
                </span>
                <Badge variant={stats?.syncQueue?.count ? 'destructive' : 'secondary'}>
                  {stats?.syncQueue?.count || 0}
                </Badge>
              </div>
            </div>

            {/* Mensaje de estado */}
            {unsyncedSales.length === 0 && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <CheckCircle2 className="h-4 w-4 text-green-500" />
                <span>Todos los datos están sincronizados</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Lista de ventas pendientes */}
      {unsyncedSales.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Últimas Ventas Sin Sincronizar</CardTitle>
            <CardDescription>
              {unsyncedSales.length} ventas esperando ser enviadas a Firebase
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {unsyncedSales.slice(0, 5).map((sale) => (
                <div 
                  key={sale.id} 
                  className="flex items-center justify-between p-3 border rounded-lg"
                >
                  <div>
                    <p className="font-medium">Venta #{sale.id.slice(-6)}</p>
                    <p className="text-sm text-muted-foreground">
                      {new Date(sale.created_at).toLocaleString('es-CO')}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">${sale.total.toFixed(2)}</p>
                    <Badge variant="outline" className="text-xs">
                      {sale.payment_method}
                    </Badge>
                  </div>
                </div>
              ))}
              
              {unsyncedSales.length > 5 && (
                <p className="text-sm text-muted-foreground text-center pt-2">
                  y {unsyncedSales.length - 5} más...
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
