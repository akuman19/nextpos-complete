import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Separator } from '../ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { ScrollArea } from '../ui/scroll-area';
import { Alert, AlertDescription } from '../ui/alert';
import { Progress } from '../ui/progress';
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
  PlayCircle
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
    status: 'ok' | 'issues';
    issues: number;
  };
}

const maintenanceTasks: MaintenanceTask[] = [
  {
    id: 'cleanup-old-data',
    name: 'Limpiar Datos Antiguos',
    description: 'Elimina registros antiguos y datos temporales para liberar espacio',
    category: 'cleanup',
    status: 'idle',
    lastRun: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
  },
  {
    id: 'optimize-database',
    name: 'Optimizar Base de Datos',
    description: 'Reorganiza y optimiza la estructura de la base de datos para mejorar el rendimiento',
    category: 'optimization',
    status: 'idle',
    lastRun: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000)
  },
  {
    id: 'backup-database',
    name: 'Respaldar Base de Datos',
    description: 'Crea una copia de seguridad completa de todos los datos',
    category: 'backup',
    status: 'idle',
    lastRun: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000)
  },
  {
    id: 'verify-integrity',
    name: 'Verificar Integridad',
    description: 'Verifica la integridad de los datos y detecta inconsistencias',
    category: 'verification',
    status: 'idle',
    lastRun: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
  },
  {
    id: 'clear-cache',
    name: 'Limpiar Caché',
    description: 'Elimina archivos temporales y caché del sistema',
    category: 'cleanup',
    status: 'idle',
    lastRun: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
  },
  {
    id: 'reindex-data',
    name: 'Reindexar Datos',
    description: 'Reconstruye los índices de la base de datos para mejorar las búsquedas',
    category: 'optimization',
    status: 'idle',
    lastRun: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
  }
];

export default function MaintenanceModule() {
  const { toast } = useToast();
  const [tasks, setTasks] = useState<MaintenanceTask[]>(maintenanceTasks);
  const [runningTask, setRunningTask] = useState<string | null>(null);
  const [systemHealth, setSystemHealth] = useState<SystemHealth>({
    database: {
      status: 'healthy',
      size: 245.8, // MB
      records: 12543,
      lastBackup: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000)
    },
    storage: {
      used: 12.5, // GB
      total: 50, // GB
      percentage: 25
    },
    performance: {
      cpu: 35,
      memory: 48,
      responseTime: 120 // ms
    },
    integrity: {
      status: 'ok',
      issues: 0
    }
  });

  const runTask = async (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task || task.status === 'running') return;

    setRunningTask(taskId);
    setTasks(prev => prev.map(t => 
      t.id === taskId ? { ...t, status: 'running' as const } : t
    ));

    // Simular ejecución de tarea
    await new Promise(resolve => setTimeout(resolve, 2000));

    setTasks(prev => prev.map(t => 
      t.id === taskId 
        ? { 
            ...t, 
            status: 'completed' as const, 
            lastRun: new Date(),
            result: 'Tarea completada exitosamente'
          } 
        : t
    ));

    setRunningTask(null);
    toast({
      title: 'Tarea completada',
      description: `${task.name} se ejecutó correctamente`,
    });
  };

  const runAllTasks = async () => {
    toast({
      title: 'Iniciando mantenimiento',
      description: 'Ejecutando todas las tareas de mantenimiento...',
    });

    for (const task of tasks) {
      if (task.status !== 'running') {
        await runTask(task.id);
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
          <Button onClick={runAllTasks} className="gradient-primary">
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
                    <span className="font-semibold">{systemHealth.database.size} MB</span>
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
                        {systemHealth.storage.used} GB / {systemHealth.storage.total} GB
                      </span>
                    </div>
                    <Progress value={systemHealth.storage.percentage} className="h-2" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Disponible</span>
                    <span className="font-semibold text-pos-success">
                      {(systemHealth.storage.total - systemHealth.storage.used).toFixed(1)} GB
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
                  <Button variant="outline" className="w-full" onClick={() => runTask('verify-integrity')}>
                    <Scan className="w-4 h-4 mr-2" />
                    Verificar Ahora
                  </Button>
                </CardContent>
              </Card>
            </div>
          </ScrollArea>
        </TabsContent>

        {/* Tareas de Mantenimiento */}
        <TabsContent value="tasks" className="flex-1 overflow-hidden mt-4">
          <ScrollArea className="h-full">
            <div className="space-y-4">
              {tasks.map((task) => (
                <Card key={task.id} className="glass">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-semibold">{task.name}</h3>
                          <Badge variant="outline">{task.category}</Badge>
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
                        </div>
                        <p className="text-sm text-muted-foreground mb-3">{task.description}</p>
                        {task.lastRun && (
                          <div className="flex items-center gap-4 text-xs text-muted-foreground">
                            <div className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              Última ejecución: {task.lastRun.toLocaleDateString()}
                            </div>
                            {task.result && (
                              <span className="text-pos-success">{task.result}</span>
                            )}
                          </div>
                        )}
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => runTask(task.id)}
                        disabled={task.status === 'running'}
                      >
                        {task.status === 'running' ? (
                          <>
                            <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                            Ejecutando...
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
                    <Button onClick={() => runTask('backup-database')} className="flex-1">
                      <Download className="w-4 h-4 mr-2" />
                      Crear Respaldo Ahora
                    </Button>
                    <Button variant="outline" className="flex-1">
                      <Upload className="w-4 h-4 mr-2" />
                      Restaurar Respaldo
                    </Button>
                  </div>
                  <Separator />
                  <div className="space-y-2">
                    <h4 className="font-semibold">Respaldos Recientes</h4>
                    <div className="space-y-2">
                      {[1, 2, 3].map((i) => (
                        <div key={i} className="flex items-center justify-between p-3 glass rounded-lg">
                          <div className="flex items-center gap-3">
                            <Archive className="w-5 h-5 text-pos-primary" />
                            <div>
                              <p className="font-medium">Respaldo {new Date(Date.now() - i * 24 * 60 * 60 * 1000).toLocaleDateString()}</p>
                              <p className="text-xs text-muted-foreground">245.8 MB</p>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button variant="ghost" size="sm">
                              <Download className="w-4 h-4" />
                            </Button>
                            <Button variant="ghost" size="sm">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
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
                      onClick={() => runTask('optimize-database')} 
                      className="w-full"
                      variant="outline"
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
                      onClick={() => runTask('reindex-data')} 
                      className="w-full"
                      variant="outline"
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
            <Card className="glass">
              <CardHeader>
                <CardTitle>Registros del Sistema</CardTitle>
                <CardDescription>
                  Historial de actividades y eventos del sistema
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {[
                    { date: new Date(), action: 'Respaldo completado', status: 'success' },
                    { date: new Date(Date.now() - 3600000), action: 'Optimización de base de datos', status: 'success' },
                    { date: new Date(Date.now() - 7200000), action: 'Verificación de integridad', status: 'success' },
                    { date: new Date(Date.now() - 86400000), action: 'Limpieza de datos antiguos', status: 'success' },
                  ].map((log, i) => (
                    <div key={i} className="flex items-center justify-between p-3 glass rounded-lg">
                      <div className="flex items-center gap-3">
                        <Clock className="w-4 h-4 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium">{log.action}</p>
                          <p className="text-xs text-muted-foreground">
                            {log.date.toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <Badge variant={log.status === 'success' ? 'default' : 'destructive'}>
                        {log.status === 'success' ? 'Éxito' : 'Error'}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </ScrollArea>
        </TabsContent>
      </Tabs>
    </div>
  );
}

