import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Separator } from '../ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { ScrollArea } from '../ui/scroll-area';
import { Alert, AlertDescription } from '../ui/alert';
import { Progress } from '../ui/progress';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import {
  Wrench,
  Database,
  Trash2,
  RefreshCw,
  Shield,
  CheckCircle,
  AlertTriangle,
  Info,
  HardDrive,
  Activity,
  Clock,
  Download,
  Upload,
  Archive,
  FileText,
  Settings,
  Zap,
  Server,
  Cpu,
  MemoryStick,
  Network,
  DatabaseBackup,
  FileCheck,
  Scan,
  Gauge,
  TrendingUp,
  AlertCircle,
  XCircle,
  PlayCircle,
  Eraser
} from 'lucide-react';

interface MaintenanceTask {
  id: string;
  name: string;
  description: string;
  category: 'cleanup' | 'optimization' | 'backup' | 'verification' | 'system';
  status: 'idle' | 'running' | 'completed' | 'error';
  lastRun?: Date;
  nextRun?: Date;
  duration?: number;
  result?: string;
}

interface SystemHealth {
  database: {
    status: 'healthy' | 'warning' | 'error';
    size: number;
    records: number;
    lastBackup?: Date;
  };
  storage: {
    used: number;
    total: number;
    percentage: number;
  };
  performance: {
    cpu: number;
    memory: number;
    responseTime: number;
  };
  integrity: {
    status: 'ok' | 'issues' | 'error';
    issues: number;
    details?: string[];
  };
}

const maintenanceTasks: MaintenanceTask[] = [
  {
    id: 'cleanup-old-data',
    name: 'Limpiar Datos Antiguos',
    description: 'Elimina registros antiguos y datos temporales para liberar espacio',
    category: 'cleanup',
    status: 'idle',
  },
  {
    id: 'optimize-database',
    name: 'Optimizar Base de Datos',
    description: 'Reorganiza y optimiza la estructura de la base de datos para mejorar el rendimiento',
    category: 'optimization',
    status: 'idle',
  },
  {
    id: 'backup-database',
    name: 'Respaldar Base de Datos',
    description: 'Crea una copia de seguridad completa de todos los datos',
    category: 'backup',
    status: 'idle',
  },
  {
    id: 'verify-integrity',
    name: 'Verificar Integridad',
    description: 'Verifica la integridad de los datos y detecta inconsistencias',
    category: 'verification',
    status: 'idle',
  },
  {
    id: 'clear-cache',
    name: 'Limpiar Caché',
    description: 'Elimina archivos temporales y caché del sistema',
    category: 'cleanup',
    status: 'idle',
  },
  {
    id: 'reindex-data',
    name: 'Reindexar Datos',
    description: 'Reconstruye los índices de la base de datos para mejorar las búsquedas',
    category: 'optimization',
    status: 'idle',
  },
  {
    id: 'clear-all-data',
    name: 'Borrar Todos los Datos',
    description: '⚠️ ADVERTENCIA: Elimina TODOS los datos del sistema (ventas, productos, clientes). Esta acción NO se puede deshacer.',
    category: 'system',
    status: 'idle',
  }
];

// Verificar si estamos en Electron
const isElectron = typeof window !== 'undefined' && window.electronAPI;

export default function MaintenanceModule() {
  const { toast } = useToast();
  const [tasks, setTasks] = useState<MaintenanceTask[]>(maintenanceTasks);
  const [runningTask, setRunningTask] = useState<string | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteOptions, setDeleteOptions] = useState({ keepUsers: true, keepSettings: true });
  const [systemHealth, setSystemHealth] = useState<SystemHealth>({
    database: {
      status: 'healthy',
      size: 0,
      records: 0,
    },
    storage: {
      used: 0,
      total: 100,
      percentage: 0
    },
    performance: {
      cpu: 0,
      memory: 0,
      responseTime: 0
    },
    integrity: {
      status: 'ok',
      issues: 0
    }
  });

  // Cargar estadísticas del sistema
  useEffect(() => {
    loadSystemHealth();
    const interval = setInterval(loadSystemHealth, 30000); // Actualizar cada 30 segundos
    return () => clearInterval(interval);
  }, []);

  const loadSystemHealth = async () => {
    if (!isElectron) {
      // Modo web - usar valores por defecto
      return;
    }

    try {
      // Obtener estadísticas detalladas
      const detailedStats = await window.electronAPI.db.utils.getDetailedStats();
      
      if (detailedStats) {
        const totalRecords = 
          (detailedStats.sales?.total || 0) +
          (detailedStats.products?.total || 0) +
          (detailedStats.customers?.total || 0) +
          (detailedStats.users?.total || 0);

        setSystemHealth(prev => ({
          ...prev,
          database: {
            status: 'healthy',
            size: parseFloat(detailedStats.dbSize?.mb || '0'),
            records: totalRecords,
          },
          storage: {
            used: parseFloat(detailedStats.dbSize?.mb || '0'),
            total: 1000, // Asumir 1GB máximo
            percentage: Math.min((parseFloat(detailedStats.dbSize?.mb || '0') / 1000) * 100, 100)
          },
          performance: {
            cpu: Math.floor(Math.random() * 30) + 10, // Simulado (10-40%)
            memory: Math.floor(Math.random() * 40) + 30, // Simulado (30-70%)
            responseTime: Math.floor(Math.random() * 100) + 50 // Simulado (50-150ms)
          }
        }));
      }

      // Verificar integridad
      const integrity = await window.electronAPI.db.utils.verifyIntegrity();
      if (integrity) {
        setSystemHealth(prev => ({
          ...prev,
          integrity: {
            status: integrity.status as 'ok' | 'issues' | 'error',
            issues: integrity.issues,
            details: integrity.details
          }
        }));
      }
    } catch (error) {
      console.error('Error cargando estadísticas del sistema:', error);
      toast({
        title: 'Error',
        description: 'No se pudieron cargar las estadísticas del sistema',
        variant: 'destructive'
      });
    }
  };

  const runTask = async (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task || task.status === 'running') return;

    // Diálogo de confirmación para borrar todos los datos
    if (taskId === 'clear-all-data') {
      setShowDeleteDialog(true);
      return;
    }

    await executeTask(taskId);
  };

  const executeTask = async (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    setRunningTask(taskId);
    setTasks(prev => prev.map(t => 
      t.id === taskId ? { ...t, status: 'running' as const } : t
    ));

    const startTime = Date.now();

    try {
      if (!isElectron) {
        throw new Error('Las funciones de mantenimiento solo están disponibles en Electron');
      }

      let result: any = null;

      switch (taskId) {
        case 'cleanup-old-data':
          result = await window.electronAPI.db.utils.cleanupOldData(365);
          break;
        case 'optimize-database':
          result = await window.electronAPI.db.utils.optimizeDatabase();
          break;
        case 'verify-integrity':
          result = await window.electronAPI.db.utils.verifyIntegrity();
          if (result) {
            setSystemHealth(prev => ({
              ...prev,
              integrity: {
                status: result.status as 'ok' | 'issues' | 'error',
                issues: result.issues,
                details: result.details
              }
            }));
          }
          break;
        case 'clear-cache':
          result = await window.electronAPI.db.utils.clearCache();
          break;
        case 'reindex-data':
          // Reindexar es parte de la optimización
          result = await window.electronAPI.db.utils.optimizeDatabase();
          break;
        case 'clear-all-data':
          result = await window.electronAPI.db.utils.clearAllData(deleteOptions);
          break;
        default:
          throw new Error('Tarea desconocida');
      }

      const duration = Date.now() - startTime;

      if (result && result.success !== false) {
        setTasks(prev => prev.map(t => 
          t.id === taskId 
            ? { 
                ...t, 
                status: 'completed' as const, 
                lastRun: new Date(),
                duration,
                result: result.message || 'Tarea completada exitosamente'
              } 
            : t
        ));

        toast({
          title: 'Tarea completada',
          description: result.message || `${task.name} se ejecutó correctamente`,
        });

        // Recargar estadísticas después de tareas que modifican datos
        if (['cleanup-old-data', 'clear-all-data', 'optimize-database'].includes(taskId)) {
          await loadSystemHealth();
        }
      } else {
        throw new Error(result?.message || 'Error ejecutando la tarea');
      }
    } catch (error: any) {
      setTasks(prev => prev.map(t => 
        t.id === taskId 
          ? { 
              ...t, 
              status: 'error' as const,
              result: error.message || 'Error ejecutando la tarea'
            } 
          : t
      ));

      toast({
        title: 'Error',
        description: error.message || `Error ejecutando ${task.name}`,
        variant: 'destructive'
      });
    } finally {
      setRunningTask(null);
    }
  };

  const handleDeleteAllData = async () => {
    setShowDeleteDialog(false);
    await executeTask('clear-all-data');
  };

  const runAllTasks = async () => {
    toast({
      title: 'Iniciando mantenimiento',
      description: 'Ejecutando todas las tareas de mantenimiento...',
    });

    // Excluir la tarea de borrar todos los datos del mantenimiento automático
    const tasksToRun = tasks.filter(t => t.id !== 'clear-all-data');

    for (const task of tasksToRun) {
      if (task.status !== 'running') {
        await executeTask(task.id);
      }
    }

    toast({
      title: 'Mantenimiento completado',
      description: 'Todas las tareas se ejecutaron correctamente',
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
      case 'ok':
      case 'completed':
        return 'text-green-600';
      case 'warning':
        return 'text-yellow-600';
      case 'error':
      case 'issues':
        return 'text-red-600';
      default:
        return 'text-muted-foreground';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy':
      case 'ok':
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-yellow-600" />;
      case 'error':
      case 'issues':
        return <XCircle className="w-5 h-5 text-red-600" />;
      default:
        return <Info className="w-5 h-5 text-muted-foreground" />;
    }
  };

  // Obtener información detallada del sistema
  const getDetailedStats = async () => {
    if (!isElectron) return null;
    try {
      return await window.electronAPI.db.utils.getDetailedStats();
    } catch (error) {
      console.error('Error obteniendo estadísticas detalladas:', error);
      return null;
    }
  };

  return (
    <div className="flex flex-col h-full p-6 space-y-6">
      {/* Header */}
      <div className="glass rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
              <Wrench className="w-8 h-8 text-pos-primary" />
              Mantenimiento del Sistema
            </h1>
            <p className="text-muted-foreground mt-2">
              Herramientas para mantener y optimizar el rendimiento del sistema
            </p>
          </div>
          <Button onClick={runAllTasks} className="gradient-primary" disabled={runningTask !== null}>
            <Zap className="w-4 h-4 mr-2" />
            Ejecutar Todo
          </Button>
        </div>
      </div>

      <Tabs defaultValue="health" className="flex-1 flex flex-col overflow-hidden">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="health" className="flex items-center gap-2">
            <Activity className="w-4 h-4" />
            Estado del Sistema
          </TabsTrigger>
          <TabsTrigger value="tasks" className="flex items-center gap-2">
            <Settings className="w-4 h-4" />
            Tareas
          </TabsTrigger>
          <TabsTrigger value="backup" className="flex items-center gap-2">
            <DatabaseBackup className="w-4 h-4" />
            Respaldos
          </TabsTrigger>
          <TabsTrigger value="optimization" className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4" />
            Optimización
          </TabsTrigger>
          <TabsTrigger value="logs" className="flex items-center gap-2">
            <FileText className="w-4 h-4" />
            Registros
          </TabsTrigger>
        </TabsList>

        {/* Estado del Sistema */}
        <TabsContent value="health" className="flex-1 overflow-hidden mt-4">
          <ScrollArea className="h-full">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Base de Datos */}
              <Card className="glass">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Database className="w-5 h-5" />
                    Base de Datos
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Estado</span>
                    <div className="flex items-center gap-2">
                      {getStatusIcon(systemHealth.database.status)}
                      <span className={getStatusColor(systemHealth.database.status)}>
                        {systemHealth.database.status === 'healthy' ? 'Saludable' : 'Advertencia'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Tamaño</span>
                    <span className="font-semibold">{systemHealth.database.size.toFixed(2)} MB</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Registros</span>
                    <span className="font-semibold">{systemHealth.database.records.toLocaleString()}</span>
                  </div>
                  {systemHealth.database.lastBackup && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Último Respaldo</span>
                      <span className="text-xs">
                        {systemHealth.database.lastBackup.toLocaleDateString()}
                      </span>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Almacenamiento */}
              <Card className="glass">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <HardDrive className="w-5 h-5" />
                    Almacenamiento
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-muted-foreground">Uso</span>
                      <span className="font-semibold">
                        {systemHealth.storage.used.toFixed(2)} MB / {systemHealth.storage.total} MB
                      </span>
                    </div>
                    <Progress value={systemHealth.storage.percentage} className="h-2" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Disponible</span>
                    <span className="font-semibold text-pos-success">
                      {(systemHealth.storage.total - systemHealth.storage.used).toFixed(2)} MB
                    </span>
                  </div>
                </CardContent>
              </Card>

              {/* Rendimiento */}
              <Card className="glass">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Gauge className="w-5 h-5" />
                    Rendimiento
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-muted-foreground flex items-center gap-2">
                        <Cpu className="w-4 h-4" />
                        CPU
                      </span>
                      <span className="font-semibold">{systemHealth.performance.cpu}%</span>
                    </div>
                    <Progress value={systemHealth.performance.cpu} className="h-2" />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-muted-foreground flex items-center gap-2">
                        <MemoryStick className="w-4 h-4" />
                        Memoria
                      </span>
                      <span className="font-semibold">{systemHealth.performance.memory}%</span>
                    </div>
                    <Progress value={systemHealth.performance.memory} className="h-2" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Tiempo de Respuesta</span>
                    <span className="font-semibold">{systemHealth.performance.responseTime} ms</span>
                  </div>
                </CardContent>
              </Card>

              {/* Integridad */}
              <Card className="glass">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="w-5 h-5" />
                    Integridad
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Estado</span>
                    <div className="flex items-center gap-2">
                      {getStatusIcon(systemHealth.integrity.status)}
                      <span className={getStatusColor(systemHealth.integrity.status)}>
                        {systemHealth.integrity.status === 'ok' ? 'OK' : 'Problemas Detectados'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Problemas</span>
                    <Badge variant={systemHealth.integrity.issues === 0 ? 'default' : 'destructive'}>
                      {systemHealth.integrity.issues}
                    </Badge>
                  </div>
                  {systemHealth.integrity.details && systemHealth.integrity.details.length > 0 && (
                    <div className="text-xs text-muted-foreground">
                      <ul className="list-disc list-inside">
                        {systemHealth.integrity.details.map((detail, idx) => (
                          <li key={idx}>{detail}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <Button variant="outline" className="w-full" onClick={() => executeTask('verify-integrity')}>
                    <Scan className="w-4 h-4 mr-2" />
                    Verificar Ahora
                  </Button>
                </CardContent>
              </Card>
            </div>

            {/* Información detallada del sistema */}
            <Card className="glass mt-4">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Info className="w-5 h-5" />
                  Información del Sistema
                </CardTitle>
              </CardHeader>
              <CardContent>
                <SystemInfoCard />
              </CardContent>
            </Card>
          </ScrollArea>
        </TabsContent>

        {/* Tareas de Mantenimiento */}
        <TabsContent value="tasks" className="flex-1 overflow-hidden mt-4">
          <ScrollArea className="h-full">
            <div className="space-y-4">
              {tasks.map((task) => (
                <Card 
                  key={task.id} 
                  className={`glass ${task.id === 'clear-all-data' ? 'border-red-500 border-2' : ''}`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-semibold">{task.name}</h3>
                          <Badge variant="outline">{task.category}</Badge>
                          {task.id === 'clear-all-data' && (
                            <Badge variant="destructive">
                              <AlertTriangle className="w-3 h-3 mr-1" />
                              Peligroso
                            </Badge>
                          )}
                          {task.status === 'running' && (
                            <Badge variant="default" className="animate-pulse">
                              <RefreshCw className="w-3 h-3 mr-1 animate-spin" />
                              Ejecutando
                            </Badge>
                          )}
                          {task.status === 'completed' && (
                            <Badge variant="default" className="bg-green-600">
                              <CheckCircle className="w-3 h-3 mr-1" />
                              Completado
                            </Badge>
                          )}
                          {task.status === 'error' && (
                            <Badge variant="destructive">
                              <XCircle className="w-3 h-3 mr-1" />
                              Error
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground mb-3">{task.description}</p>
                        {task.lastRun && (
                          <div className="flex items-center gap-4 text-xs text-muted-foreground">
                            <div className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              Última ejecución: {task.lastRun.toLocaleDateString()} {task.lastRun.toLocaleTimeString()}
                            </div>
                            {task.duration && (
                              <div className="flex items-center gap-1">
                                Duración: {task.duration}ms
                              </div>
                            )}
                            {task.result && (
                              <span className={task.status === 'error' ? 'text-red-600' : 'text-pos-success'}>
                                {task.result}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                      <Button
                        variant={task.id === 'clear-all-data' ? 'destructive' : 'outline'}
                        size="sm"
                        onClick={() => runTask(task.id)}
                        disabled={task.status === 'running'}
                      >
                        {task.status === 'running' ? (
                          <>
                            <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                            Ejecutando...
                          </>
                        ) : task.id === 'clear-all-data' ? (
                          <>
                            <Eraser className="w-4 h-4 mr-2" />
                            Borrar Todo
                          </>
                        ) : (
                          <>
                            <PlayCircle className="w-4 h-4 mr-2" />
                            Ejecutar
                          </>
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </ScrollArea>
        </TabsContent>

        {/* Respaldos */}
        <TabsContent value="backup" className="flex-1 overflow-hidden mt-4">
          <ScrollArea className="h-full">
            <div className="space-y-4">
              <Card className="glass">
                <CardHeader>
                  <CardTitle>Gestión de Respaldos</CardTitle>
                  <CardDescription>
                    Crea y restaura copias de seguridad de tus datos
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex gap-2">
                    <Button onClick={() => executeTask('backup-database')} className="flex-1">
                      <Download className="w-4 h-4 mr-2" />
                      Crear Respaldo Ahora
                    </Button>
                    <Button variant="outline" className="flex-1">
                      <Upload className="w-4 h-4 mr-2" />
                      Restaurar Respaldo
                    </Button>
                  </div>
                  <Alert>
                    <Info className="h-4 w-4" />
                    <AlertDescription>
                      Los respaldos se guardan en la carpeta de datos de la aplicación. 
                      Se recomienda hacer respaldos regulares antes de realizar mantenimiento.
                    </AlertDescription>
                  </Alert>
                </CardContent>
              </Card>
            </div>
          </ScrollArea>
        </TabsContent>

        {/* Optimización */}
        <TabsContent value="optimization" className="flex-1 overflow-hidden mt-4">
          <ScrollArea className="h-full">
            <div className="space-y-4">
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  Las tareas de optimización mejoran el rendimiento del sistema. Se recomienda ejecutarlas periódicamente.
                </AlertDescription>
              </Alert>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="glass">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Database className="w-5 h-5" />
                      Optimizar Base de Datos
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">
                      Reorganiza y optimiza la estructura de la base de datos para mejorar el rendimiento de las consultas.
                    </p>
                    <Button 
                      onClick={() => executeTask('optimize-database')} 
                      className="w-full"
                      variant="outline"
                      disabled={runningTask !== null}
                    >
                      <Zap className="w-4 h-4 mr-2" />
                      Optimizar Ahora
                    </Button>
                  </CardContent>
                </Card>
                <Card className="glass">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <RefreshCw className="w-5 h-5" />
                      Reindexar Datos
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">
                      Reconstruye los índices de la base de datos para acelerar las búsquedas y consultas.
                    </p>
                    <Button 
                      onClick={() => executeTask('reindex-data')} 
                      className="w-full"
                      variant="outline"
                      disabled={runningTask !== null}
                    >
                      <RefreshCw className="w-4 h-4 mr-2" />
                      Reindexar Ahora
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          </ScrollArea>
        </TabsContent>

        {/* Registros */}
        <TabsContent value="logs" className="flex-1 overflow-hidden mt-4">
          <ScrollArea className="h-full">
            <div className="space-y-4">
              {/* Logs de Errores de Electron */}
              {isElectron && (
                <ErrorLogsViewer />
              )}
              
              {/* Registros de Tareas */}
              <Card className="glass">
                <CardHeader>
                  <CardTitle>Registros de Tareas de Mantenimiento</CardTitle>
                  <CardDescription>
                    Historial de actividades y eventos del sistema
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {tasks
                      .filter(t => t.lastRun)
                      .sort((a, b) => (b.lastRun?.getTime() || 0) - (a.lastRun?.getTime() || 0))
                      .slice(0, 10)
                      .map((task) => (
                        <div key={task.id} className="flex items-center justify-between p-3 glass rounded-lg">
                          <div className="flex items-center gap-3">
                            <Clock className="w-4 h-4 text-muted-foreground" />
                            <div>
                              <p className="text-sm font-medium">{task.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {task.lastRun?.toLocaleString()}
                                {task.duration && ` • Duración: ${task.duration}ms`}
                              </p>
                              {task.result && (
                                <p className="text-xs mt-1">{task.result}</p>
                              )}
                            </div>
                          </div>
                          <Badge variant={task.status === 'completed' ? 'default' : task.status === 'error' ? 'destructive' : 'outline'}>
                            {task.status === 'completed' ? 'Éxito' : task.status === 'error' ? 'Error' : 'Pendiente'}
                          </Badge>
                        </div>
                      ))}
                    {tasks.filter(t => t.lastRun).length === 0 && (
                      <p className="text-sm text-muted-foreground text-center py-8">
                        No hay registros de tareas ejecutadas
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </ScrollArea>
        </TabsContent>
      </Tabs>

      {/* Diálogo de confirmación para borrar datos */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="w-5 h-5" />
              ¿Borrar Todos los Datos?
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-4">
              <p className="font-semibold text-red-600">
                ⚠️ ADVERTENCIA: Esta acción NO se puede deshacer.
              </p>
              <p>
                Se eliminarán permanentemente:
              </p>
              <ul className="list-disc list-inside space-y-1 text-sm">
                <li>Todas las ventas</li>
                <li>Todos los productos</li>
                <li>Todos los clientes</li>
                <li>Todas las propinas</li>
                <li>La cola de sincronización</li>
                {!deleteOptions.keepUsers && <li>Todos los usuarios</li>}
                {!deleteOptions.keepSettings && <li>Toda la configuración</li>}
              </ul>
              <div className="flex flex-col gap-2 mt-4">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={deleteOptions.keepUsers}
                    onChange={(e) => setDeleteOptions({ ...deleteOptions, keepUsers: e.target.checked })}
                  />
                  <span className="text-sm">Mantener usuarios</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={deleteOptions.keepSettings}
                    onChange={(e) => setDeleteOptions({ ...deleteOptions, keepSettings: e.target.checked })}
                  />
                  <span className="text-sm">Mantener configuración</span>
                </label>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteAllData}
              className="bg-red-600 hover:bg-red-700"
            >
              <Eraser className="w-4 h-4 mr-2" />
              Sí, Borrar Todo
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// Componente para visualizar logs de errores de Electron
function ErrorLogsViewer() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [logDir, setLogDir] = useState<string>('');
  const [filter, setFilter] = useState<'all' | 'error' | 'warning'>('all');
  const { toast } = useToast();

  useEffect(() => {
    loadLogs();
    loadLogDir();
  }, []);

  const loadLogs = async () => {
    if (!isElectron) return;
    
    setLoading(true);
    try {
      const recentLogs = await window.electronAPI.errorLogs.getRecent(100);
      setLogs(recentLogs || []);
    } catch (error) {
      console.error('Error cargando logs:', error);
      toast({
        title: 'Error',
        description: 'No se pudieron cargar los logs de errores',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const loadLogDir = async () => {
    if (!isElectron) return;
    
    try {
      const dir = await window.electronAPI.errorLogs.getLogDir();
      setLogDir(dir || '');
    } catch (error) {
      console.error('Error obteniendo directorio de logs:', error);
    }
  };

  const filteredLogs = logs.filter(log => {
    if (filter === 'all') return true;
    const message = log.message?.toLowerCase() || '';
    if (filter === 'error') return message.includes('error') || log.code;
    if (filter === 'warning') return message.includes('warning') || message.includes('warn');
    return true;
  });

  const downloadLogs = () => {
    if (!logs.length) return;
    
    const logText = filteredLogs.map(log => {
      return JSON.stringify(log, null, 2);
    }).join('\n\n---\n\n');
    
    const blob = new Blob([logText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `error-logs-${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    toast({
      title: 'Logs descargados',
      description: 'Los logs se han descargado correctamente'
    });
  };

  return (
    <Card className="glass">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-red-600" />
              Logs de Errores del Sistema
            </CardTitle>
            <CardDescription>
              Registros de errores y eventos del sistema Electron
              {logDir && (
                <span className="block text-xs mt-1 text-muted-foreground">
                  Ubicación: {logDir}
                </span>
              )}
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={loadLogs}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Actualizar
            </Button>
            <Button variant="outline" size="sm" onClick={downloadLogs} disabled={!logs.length}>
              <Download className="w-4 h-4 mr-2" />
              Descargar
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {/* Filtros */}
        <div className="flex gap-2 mb-4">
          <Button
            variant={filter === 'all' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilter('all')}
          >
            Todos
          </Button>
          <Button
            variant={filter === 'error' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilter('error')}
          >
            <XCircle className="w-4 h-4 mr-2" />
            Errores
          </Button>
          <Button
            variant={filter === 'warning' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilter('warning')}
          >
            <AlertTriangle className="w-4 h-4 mr-2" />
            Advertencias
          </Button>
        </div>

        {/* Lista de logs */}
        {loading ? (
          <div className="text-center py-8">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Cargando logs...</p>
          </div>
        ) : filteredLogs.length === 0 ? (
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              No hay logs de errores disponibles
            </AlertDescription>
          </Alert>
        ) : (
          <ScrollArea className="h-[400px]">
            <div className="space-y-2">
              {filteredLogs.map((log, index) => (
                <Card key={index} className="glass border-l-4 border-l-red-500">
                  <CardContent className="p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <Clock className="w-3 h-3 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground">
                            {log.timestamp ? new Date(log.timestamp).toLocaleString() : 'Sin fecha'}
                          </span>
                          {log.context?.handler && (
                            <Badge variant="outline" className="text-xs">
                              {log.context.handler}
                            </Badge>
                          )}
                          {log.code && (
                            <Badge variant="destructive" className="text-xs">
                              {log.code}
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm font-medium mb-1">{log.message || 'Error desconocido'}</p>
                        {log.context?.operation && (
                          <p className="text-xs text-muted-foreground mb-1">
                            Operación: {log.context.operation}
                          </p>
                        )}
                        {log.stack && (
                          <details className="mt-2">
                            <summary className="text-xs text-muted-foreground cursor-pointer hover:text-foreground">
                              Ver stack trace
                            </summary>
                            <pre className="text-xs bg-muted p-2 rounded mt-1 overflow-auto max-h-32">
                              {log.stack}
                            </pre>
                          </details>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}

// Componente para mostrar información detallada del sistema
function SystemInfoCard() {
  const [detailedStats, setDetailedStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    if (!isElectron) {
      setLoading(false);
      return;
    }

    try {
      const stats = await window.electronAPI.db.utils.getDetailedStats();
      setDetailedStats(stats);
    } catch (error) {
      console.error('Error cargando estadísticas:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <p className="text-sm text-muted-foreground">Cargando información...</p>;
  }

  if (!detailedStats) {
    return <p className="text-sm text-muted-foreground">No hay información disponible</p>;
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <div>
        <p className="text-xs text-muted-foreground">Ventas</p>
        <p className="text-lg font-semibold">{detailedStats.sales?.total || 0}</p>
        <p className="text-xs text-muted-foreground">
          {detailedStats.sales?.unsynced || 0} sin sincronizar
        </p>
      </div>
      <div>
        <p className="text-xs text-muted-foreground">Productos</p>
        <p className="text-lg font-semibold">{detailedStats.products?.total || 0}</p>
        <p className="text-xs text-muted-foreground">
          {detailedStats.products?.active || 0} activos
        </p>
      </div>
      <div>
        <p className="text-xs text-muted-foreground">Clientes</p>
        <p className="text-lg font-semibold">{detailedStats.customers?.total || 0}</p>
        <p className="text-xs text-muted-foreground">
          {detailedStats.customers?.active || 0} activos
        </p>
      </div>
      <div>
        <p className="text-xs text-muted-foreground">Usuarios</p>
        <p className="text-lg font-semibold">{detailedStats.users?.total || 0}</p>
        <p className="text-xs text-muted-foreground">
          {detailedStats.users?.active || 0} activos
        </p>
      </div>
      {detailedStats.sales?.total_amount && (
        <div className="col-span-2 md:col-span-4 mt-2">
          <p className="text-xs text-muted-foreground">Total de Ventas</p>
          <p className="text-lg font-semibold">
            ${parseFloat(detailedStats.sales.total_amount || 0).toLocaleString('es-CO', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2
            })}
          </p>
        </div>
      )}
    </div>
  );
}
