import React, { useState, useRef } from 'react';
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
  Alert,
  AlertDescription,
  AlertTitle
} from "@/components/ui/alert";
import {
  HardDrive,
  Download,
  Upload,
  Clock,
  Calendar,
  Settings,
  Database,
  FileText,
  Users,
  ShoppingCart,
  BarChart3,
  Shield,
  Play,
  Pause,
  Trash2,
  Edit,
  Copy,
  RotateCcw,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Info,
  Zap,
  Save,
  Archive,
  RefreshCw,
  Monitor,
  Timer,
  FolderOpen,
  Package
} from 'lucide-react';
import { useBackup } from '@/hooks/useBackup';
import { BackupSchedule, RestoreOptions } from '@/services/backupService';
import { useToast } from '@/hooks/use-toast';

interface BackupManagementModuleProps {
  onClose?: () => void;
}

interface BackupFormData {
  name: string;
  description: string;
  modules: string[];
  compression: boolean;
}

interface ScheduleFormData {
  name: string;
  enabled: boolean;
  frequency: 'daily' | 'weekly' | 'monthly';
  time: string;
  daysOfWeek: number[];
  dayOfMonth: number;
  modules: string[];
  retention: number;
  compression: boolean;
  location: 'local' | 'cloud';
  notifications: boolean;
}

const defaultBackupForm: BackupFormData = {
  name: '',
  description: '',
  modules: ['all'],
  compression: true
};

const defaultScheduleForm: ScheduleFormData = {
  name: '',
  enabled: true,
  frequency: 'daily',
  time: '02:00',
  daysOfWeek: [1], // Monday
  dayOfMonth: 1,
  modules: ['all'],
  retention: 30,
  compression: true,
  location: 'local',
  notifications: true
};

const statusColors = {
  completed: 'bg-green-100 text-green-800',
  failed: 'bg-red-100 text-red-800',
  in_progress: 'bg-blue-100 text-blue-800'
};

const typeColors = {
  manual: 'bg-blue-100 text-blue-800',
  automatic: 'bg-green-100 text-green-800',
  scheduled: 'bg-purple-100 text-purple-800'
};

const frequencyLabels = {
  daily: 'Diario',
  weekly: 'Semanal',
  monthly: 'Mensual'
};

const daysOfWeek = [
  { value: 0, label: 'Dom' },
  { value: 1, label: 'Lun' },
  { value: 2, label: 'Mar' },
  { value: 3, label: 'Mié' },
  { value: 4, label: 'Jue' },
  { value: 5, label: 'Vie' },
  { value: 6, label: 'Sáb' }
];

export default function BackupManagementModule({ onClose }: BackupManagementModuleProps) {
  const {
    backups,
    schedules,
    stats,
    isLoading,
    isBackupRunning,
    createBackup,
    deleteBackup,
    downloadBackup,
    uploadBackup,
    restoreFromBackup,
    createSchedule,
    updateSchedule,
    deleteSchedule,
    refreshData,
    formatSize,
    getModulesList
  } = useBackup();

  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState('backups');
  const [isCreatingBackup, setIsCreatingBackup] = useState(false);
  const [isCreatingSchedule, setIsCreatingSchedule] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [backupForm, setBackupForm] = useState<BackupFormData>(defaultBackupForm);
  const [scheduleForm, setScheduleForm] = useState<ScheduleFormData>(defaultScheduleForm);
  const [editingSchedule, setEditingSchedule] = useState<BackupSchedule | null>(null);
  const [selectedBackupForRestore, setSelectedBackupForRestore] = useState<string>('');
  const [restoreOptions, setRestoreOptions] = useState<RestoreOptions>({
    backupId: '',
    modules: ['all'],
    overwrite: true,
    preserveExisting: false,
    createBackupBeforeRestore: true
  });

  const modulesList = getModulesList();

  // Crear respaldo manual
  const handleCreateBackup = async () => {
    if (isBackupRunning) {
      toast({
        title: "Error",
        description: "Ya hay un respaldo en progreso",
        variant: "destructive"
      });
      return;
    }

    try {
      setIsCreatingBackup(true);
      await createBackup(
        backupForm.modules,
        backupForm.name || undefined,
        backupForm.description || undefined,
        backupForm.compression
      );

      toast({
        title: "Respaldo Creado",
        description: "El respaldo se ha creado exitosamente"
      });

      setBackupForm(defaultBackupForm);
      setIsCreatingBackup(false);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al crear respaldo",
        variant: "destructive"
      });
      setIsCreatingBackup(false);
    }
  };

  // Eliminar respaldo
  const handleDeleteBackup = async (backupId: string) => {
    if (confirm('¿Está seguro de que desea eliminar este respaldo?')) {
      const success = deleteBackup(backupId);
      if (success) {
        toast({
          title: "Respaldo Eliminado",
          description: "El respaldo se ha eliminado correctamente"
        });
      } else {
        toast({
          title: "Error",
          description: "No se pudo eliminar el respaldo",
          variant: "destructive"
        });
      }
    }
  };

  // Subir respaldo desde archivo
  const handleUploadBackup = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      await uploadBackup(file);
      toast({
        title: "Respaldo Importado",
        description: "El respaldo se ha importado exitosamente"
      });
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al importar respaldo",
        variant: "destructive"
      });
    }

    // Limpiar input
    event.target.value = '';
  };

  // Restaurar desde respaldo
  const handleRestore = async () => {
    if (!selectedBackupForRestore) {
      toast({
        title: "Error",
        description: "Seleccione un respaldo para restaurar",
        variant: "destructive"
      });
      return;
    }

    if (!confirm('¿Está seguro de que desea restaurar desde este respaldo? Esta acción puede sobrescribir datos existentes.')) {
      return;
    }

    try {
      setIsRestoring(true);
      await restoreFromBackup({
        ...restoreOptions,
        backupId: selectedBackupForRestore
      });

      toast({
        title: "Restauración Completada",
        description: "El sistema se reiniciará para aplicar los cambios"
      });
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al restaurar",
        variant: "destructive"
      });
    } finally {
      setIsRestoring(false);
    }
  };

  // Crear/actualizar programación
  const handleSaveSchedule = async () => {
    try {
      if (editingSchedule) {
        updateSchedule(editingSchedule.id, scheduleForm);
        toast({
          title: "Programación Actualizada",
          description: "La programación se ha actualizado correctamente"
        });
      } else {
        createSchedule(scheduleForm);
        toast({
          title: "Programación Creada",
          description: "La programación se ha creado correctamente"
        });
      }

      setScheduleForm(defaultScheduleForm);
      setEditingSchedule(null);
      setIsCreatingSchedule(false);
    } catch (error) {
      toast({
        title: "Error",
        description: "Error al guardar la programación",
        variant: "destructive"
      });
    }
  };

  // Editar programación
  const handleEditSchedule = (schedule: BackupSchedule) => {
    setScheduleForm({
      name: schedule.name,
      enabled: schedule.enabled,
      frequency: schedule.frequency,
      time: schedule.time,
      daysOfWeek: schedule.daysOfWeek || [1],
      dayOfMonth: schedule.dayOfMonth || 1,
      modules: schedule.modules,
      retention: schedule.retention,
      compression: schedule.compression,
      location: schedule.location,
      notifications: schedule.notifications
    });
    setEditingSchedule(schedule);
    setIsCreatingSchedule(true);
  };

  // Eliminar programación
  const handleDeleteSchedule = (scheduleId: string) => {
    if (confirm('¿Está seguro de que desea eliminar esta programación?')) {
      const success = deleteSchedule(scheduleId);
      if (success) {
        toast({
          title: "Programación Eliminada",
          description: "La programación se ha eliminado correctamente"
        });
      }
    }
  };

  return (
    <Card className="w-full h-full max-w-7xl mx-auto">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HardDrive className="h-6 w-6 text-blue-500" />
            <CardTitle>Sistema de Respaldos y Restauración</CardTitle>
            <Badge variant="secondary">{stats.totalBackups} Respaldos</Badge>
            {isBackupRunning && (
              <Badge variant="default" className="animate-pulse">
                En Progreso
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={refreshData} disabled={isLoading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
              Actualizar
            </Button>
            {onClose && (
              <Button variant="outline" size="sm" onClick={onClose}>
                Cerrar
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="backups" className="flex items-center gap-2">
              <Archive className="h-4 w-4" />
              Respaldos
            </TabsTrigger>
            <TabsTrigger value="restore" className="flex items-center gap-2">
              <RotateCcw className="h-4 w-4" />
              Restauración
            </TabsTrigger>
            <TabsTrigger value="schedules" className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Programaciones
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Estadísticas
            </TabsTrigger>
          </TabsList>

          {/* Pestaña de Respaldos */}
          <TabsContent value="backups" className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Gestión de Respaldos</h3>
              <div className="flex gap-2">
                <Button variant="outline" onClick={handleUploadBackup}>
                  <Upload className="h-4 w-4 mr-2" />
                  Importar
                </Button>
                <Dialog open={isCreatingBackup} onOpenChange={setIsCreatingBackup}>
                  <DialogTrigger asChild>
                    <Button disabled={isBackupRunning}>
                      <Archive className="h-4 w-4 mr-2" />
                      Nuevo Respaldo
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl">
                    <DialogHeader>
                      <DialogTitle>Crear Nuevo Respaldo</DialogTitle>
                      <DialogDescription>
                        Configure los parámetros para el respaldo manual
                      </DialogDescription>
                    </DialogHeader>
                    
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="backup-name">Nombre del Respaldo</Label>
                          <Input
                            id="backup-name"
                            value={backupForm.name}
                            onChange={(e) => setBackupForm({...backupForm, name: e.target.value})}
                            placeholder="Respaldo Manual"
                          />
                        </div>
                        <div className="flex items-center space-x-2 pt-6">
                          <Checkbox
                            id="compression"
                            checked={backupForm.compression}
                            onCheckedChange={(checked) => setBackupForm({...backupForm, compression: !!checked})}
                          />
                          <Label htmlFor="compression">Comprimir respaldo</Label>
                        </div>
                      </div>

                      <div>
                        <Label htmlFor="backup-description">Descripción (Opcional)</Label>
                        <Textarea
                          id="backup-description"
                          value={backupForm.description}
                          onChange={(e) => setBackupForm({...backupForm, description: e.target.value})}
                          placeholder="Descripción del respaldo..."
                          rows={3}
                        />
                      </div>

                      <div>
                        <Label>Módulos a Respaldar</Label>
                        <div className="grid grid-cols-2 gap-2 mt-2">
                          {modulesList.map((module) => (
                            <div key={module.value} className="flex items-center space-x-2">
                              <Checkbox
                                id={`module-${module.value}`}
                                checked={backupForm.modules.includes(module.value)}
                                onCheckedChange={(checked) => {
                                  if (module.value === 'all') {
                                    setBackupForm({...backupForm, modules: checked ? ['all'] : []});
                                  } else {
                                    const newModules = checked
                                      ? [...backupForm.modules.filter(m => m !== 'all'), module.value]
                                      : backupForm.modules.filter(m => m !== module.value);
                                    setBackupForm({...backupForm, modules: newModules});
                                  }
                                }}
                              />
                              <Label htmlFor={`module-${module.value}`} className="text-sm">
                                <div>
                                  <div className="font-medium">{module.label}</div>
                                  <div className="text-xs text-muted-foreground">{module.description}</div>
                                </div>
                              </Label>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="flex justify-end space-x-2">
                        <Button variant="outline" onClick={() => setIsCreatingBackup(false)}>
                          Cancelar
                        </Button>
                        <Button onClick={handleCreateBackup} disabled={isBackupRunning}>
                          {isBackupRunning ? (
                            <>
                              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2" />
                              Creando...
                            </>
                          ) : (
                            <>
                              <Archive className="h-4 w-4 mr-2" />
                              Crear Respaldo
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </div>

            {/* Lista de respaldos */}
            <ScrollArea className="h-96">
              <div className="space-y-3">
                {backups.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Archive className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p>No hay respaldos disponibles</p>
                    <p className="text-sm">Cree su primer respaldo para comenzar</p>
                  </div>
                ) : (
                  backups.map((backup) => (
                    <Card key={backup.id} className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Archive className="h-5 w-5 text-blue-500" />
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <h4 className="font-medium">{backup.name}</h4>
                              <Badge variant="outline" className={statusColors[backup.status]}>
                                {backup.status === 'completed' ? 'Completado' :
                                 backup.status === 'failed' ? 'Fallido' : 'En Progreso'}
                              </Badge>
                              <Badge variant="outline" className={typeColors[backup.type]}>
                                {backup.type === 'manual' ? 'Manual' :
                                 backup.type === 'automatic' ? 'Automático' : 'Programado'}
                              </Badge>
                              {backup.compressed && (
                                <Badge variant="outline" className="text-xs">
                                  Comprimido
                                </Badge>
                              )}
                            </div>
                            {backup.description && (
                              <p className="text-sm text-gray-600 mt-1">{backup.description}</p>
                            )}
                            <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                              <span>{new Date(backup.timestamp).toLocaleString()}</span>
                              <span>{formatSize(backup.size)}</span>
                              <span>{backup.modules.length} módulos</span>
                              <span>v{backup.version}</span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          {backup.status === 'completed' && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => downloadBackup(backup.id)}
                              >
                                <Download className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedBackupForRestore(backup.id);
                                  setActiveTab('restore');
                                }}
                              >
                                <RotateCcw className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDeleteBackup(backup.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))
                )}
              </div>
            </ScrollArea>

            <input
              ref={fileInputRef}
              type="file"
              accept=".bak,.json"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Subir archivo de respaldo"
            />
          </TabsContent>

          {/* Pestaña de Restauración */}
          <TabsContent value="restore" className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Restaurar desde Respaldo</h3>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <Card className="p-4">
                <h4 className="font-medium mb-3">Seleccionar Respaldo</h4>
                <Select value={selectedBackupForRestore} onValueChange={setSelectedBackupForRestore}>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccione un respaldo..." />
                  </SelectTrigger>
                  <SelectContent>
                    {backups.filter(b => b.status === 'completed').map((backup) => (
                      <SelectItem key={backup.id} value={backup.id}>
                        <div className="flex items-center gap-2">
                          <Archive className="h-4 w-4" />
                          <div>
                            <div className="font-medium">{backup.name}</div>
                            <div className="text-xs text-muted-foreground">
                              {new Date(backup.timestamp).toLocaleString()} - {formatSize(backup.size)}
                            </div>
                          </div>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Card>

              <Card className="p-4">
                <h4 className="font-medium mb-3">Opciones de Restauración</h4>
                <div className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="overwrite"
                      checked={restoreOptions.overwrite}
                      onCheckedChange={(checked) => setRestoreOptions({...restoreOptions, overwrite: !!checked})}
                    />
                    <Label htmlFor="overwrite">Sobrescribir datos existentes</Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="preserve"
                      checked={restoreOptions.preserveExisting}
                      onCheckedChange={(checked) => setRestoreOptions({...restoreOptions, preserveExisting: !!checked})}
                    />
                    <Label htmlFor="preserve">Preservar configuraciones actuales</Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="backup-before"
                      checked={restoreOptions.createBackupBeforeRestore}
                      onCheckedChange={(checked) => setRestoreOptions({...restoreOptions, createBackupBeforeRestore: !!checked})}
                    />
                    <Label htmlFor="backup-before">Crear respaldo antes de restaurar</Label>
                  </div>
                </div>
              </Card>
            </div>

            <Card className="p-4">
              <h4 className="font-medium mb-3">Módulos a Restaurar</h4>
              <div className="grid grid-cols-3 gap-2">
                {modulesList.map((module) => (
                  <div key={module.value} className="flex items-center space-x-2">
                    <Checkbox
                      id={`restore-${module.value}`}
                      checked={restoreOptions.modules.includes(module.value)}
                      onCheckedChange={(checked) => {
                        if (module.value === 'all') {
                          setRestoreOptions({...restoreOptions, modules: checked ? ['all'] : []});
                        } else {
                          const newModules = checked
                            ? [...restoreOptions.modules.filter(m => m !== 'all'), module.value]
                            : restoreOptions.modules.filter(m => m !== module.value);
                          setRestoreOptions({...restoreOptions, modules: newModules});
                        }
                      }}
                    />
                    <Label htmlFor={`restore-${module.value}`} className="text-sm">
                      {module.label}
                    </Label>
                  </div>
                ))}
              </div>
            </Card>

            {selectedBackupForRestore && (
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Advertencia</AlertTitle>
                <AlertDescription>
                  La restauración puede sobrescribir datos existentes. Se recomienda crear un respaldo antes de continuar.
                  El sistema se reiniciará automáticamente después de la restauración.
                </AlertDescription>
              </Alert>
            )}

            <div className="flex justify-end">
              <Button 
                onClick={handleRestore}
                disabled={!selectedBackupForRestore || isRestoring}
                className="min-w-[200px]"
              >
                {isRestoring ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2" />
                    Restaurando...
                  </>
                ) : (
                  <>
                    <RotateCcw className="h-4 w-4 mr-2" />
                    Restaurar Sistema
                  </>
                )}
              </Button>
            </div>
          </TabsContent>

          {/* Pestaña de Programaciones */}
          <TabsContent value="schedules" className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Respaldos Programados</h3>
              <Dialog open={isCreatingSchedule} onOpenChange={setIsCreatingSchedule}>
                <DialogTrigger asChild>
                  <Button>
                    <Clock className="h-4 w-4 mr-2" />
                    Nueva Programación
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>
                      {editingSchedule ? 'Editar Programación' : 'Nueva Programación'}
                    </DialogTitle>
                    <DialogDescription>
                      Configure los respaldos automáticos programados
                    </DialogDescription>
                  </DialogHeader>
                  
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="schedule-name">Nombre de la Programación</Label>
                        <Input
                          id="schedule-name"
                          value={scheduleForm.name}
                          onChange={(e) => setScheduleForm({...scheduleForm, name: e.target.value})}
                          placeholder="Respaldo Diario"
                        />
                      </div>
                      <div className="flex items-center space-x-2 pt-6">
                        <Switch
                          id="schedule-enabled"
                          checked={scheduleForm.enabled}
                          onCheckedChange={(enabled) => setScheduleForm({...scheduleForm, enabled})}
                        />
                        <Label htmlFor="schedule-enabled">Habilitado</Label>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <Label htmlFor="frequency">Frecuencia</Label>
                        <Select value={scheduleForm.frequency} onValueChange={(frequency: any) => setScheduleForm({...scheduleForm, frequency})}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="daily">Diario</SelectItem>
                            <SelectItem value="weekly">Semanal</SelectItem>
                            <SelectItem value="monthly">Mensual</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="time">Hora</Label>
                        <Input
                          id="time"
                          type="time"
                          value={scheduleForm.time}
                          onChange={(e) => setScheduleForm({...scheduleForm, time: e.target.value})}
                        />
                      </div>
                      <div>
                        <Label htmlFor="retention">Retención (días)</Label>
                        <Input
                          id="retention"
                          type="number"
                          min="1"
                          max="365"
                          value={scheduleForm.retention}
                          onChange={(e) => setScheduleForm({...scheduleForm, retention: parseInt(e.target.value)})}
                        />
                      </div>
                    </div>

                    {scheduleForm.frequency === 'weekly' && (
                      <div>
                        <Label>Días de la Semana</Label>
                        <div className="flex gap-2 mt-2">
                          {daysOfWeek.map((day) => (
                            <div key={day.value} className="flex items-center space-x-1">
                              <Checkbox
                                id={`day-${day.value}`}
                                checked={scheduleForm.daysOfWeek.includes(day.value)}
                                onCheckedChange={(checked) => {
                                  const newDays = checked
                                    ? [...scheduleForm.daysOfWeek, day.value]
                                    : scheduleForm.daysOfWeek.filter(d => d !== day.value);
                                  setScheduleForm({...scheduleForm, daysOfWeek: newDays});
                                }}
                              />
                              <Label htmlFor={`day-${day.value}`} className="text-sm">
                                {day.label}
                              </Label>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {scheduleForm.frequency === 'monthly' && (
                      <div>
                        <Label htmlFor="day-of-month">Día del Mes</Label>
                        <Input
                          id="day-of-month"
                          type="number"
                          min="1"
                          max="31"
                          value={scheduleForm.dayOfMonth}
                          onChange={(e) => setScheduleForm({...scheduleForm, dayOfMonth: parseInt(e.target.value)})}
                        />
                      </div>
                    )}

                    <div>
                      <Label>Módulos a Respaldar</Label>
                      <div className="grid grid-cols-2 gap-2 mt-2">
                        {modulesList.map((module) => (
                          <div key={module.value} className="flex items-center space-x-2">
                            <Checkbox
                              id={`schedule-module-${module.value}`}
                              checked={scheduleForm.modules.includes(module.value)}
                              onCheckedChange={(checked) => {
                                if (module.value === 'all') {
                                  setScheduleForm({...scheduleForm, modules: checked ? ['all'] : []});
                                } else {
                                  const newModules = checked
                                    ? [...scheduleForm.modules.filter(m => m !== 'all'), module.value]
                                    : scheduleForm.modules.filter(m => m !== module.value);
                                  setScheduleForm({...scheduleForm, modules: newModules});
                                }
                              }}
                            />
                            <Label htmlFor={`schedule-module-${module.value}`} className="text-sm">
                              {module.label}
                            </Label>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="schedule-compression"
                          checked={scheduleForm.compression}
                          onCheckedChange={(compression) => setScheduleForm({...scheduleForm, compression: !!compression})}
                        />
                        <Label htmlFor="schedule-compression">Comprimir respaldos</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="schedule-notifications"
                          checked={scheduleForm.notifications}
                          onCheckedChange={(notifications) => setScheduleForm({...scheduleForm, notifications: !!notifications})}
                        />
                        <Label htmlFor="schedule-notifications">Enviar notificaciones</Label>
                      </div>
                    </div>

                    <div className="flex justify-end space-x-2">
                      <Button variant="outline" onClick={() => {
                        setIsCreatingSchedule(false);
                        setEditingSchedule(null);
                        setScheduleForm(defaultScheduleForm);
                      }}>
                        Cancelar
                      </Button>
                      <Button onClick={handleSaveSchedule}>
                        <Save className="h-4 w-4 mr-2" />
                        {editingSchedule ? 'Actualizar' : 'Crear'} Programación
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            <div className="space-y-3">
              {schedules.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No hay programaciones configuradas</p>
                  <p className="text-sm">Configure respaldos automáticos para mayor seguridad</p>
                </div>
              ) : (
                schedules.map((schedule) => (
                  <Card key={schedule.id} className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Clock className="h-5 w-5 text-blue-500" />
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h4 className="font-medium">{schedule.name}</h4>
                            <Badge variant={schedule.enabled ? "default" : "secondary"}>
                              {schedule.enabled ? 'Activo' : 'Inactivo'}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                            <span>{frequencyLabels[schedule.frequency]} a las {schedule.time}</span>
                            <span>Retener {schedule.retention} días</span>
                            <span>{schedule.modules.length} módulos</span>
                            {schedule.compression && <span>Comprimido</span>}
                          </div>
                          {schedule.nextRun && (
                            <div className="text-sm text-green-600 mt-1">
                              Próxima ejecución: {new Date(schedule.nextRun).toLocaleString()}
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={schedule.enabled}
                          onCheckedChange={(enabled) => updateSchedule(schedule.id, { enabled })}
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditSchedule(schedule)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDeleteSchedule(schedule.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          {/* Pestaña de Estadísticas */}
          <TabsContent value="analytics" className="space-y-4">
            <h3 className="text-lg font-semibold">Estadísticas de Respaldos</h3>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="p-4">
                <div className="flex items-center gap-2">
                  <Archive className="h-5 w-5 text-blue-500" />
                  <div>
                    <p className="text-sm text-gray-600">Total Respaldos</p>
                    <p className="text-2xl font-bold">{stats.totalBackups}</p>
                  </div>
                </div>
              </Card>
              
              <Card className="p-4">
                <div className="flex items-center gap-2">
                  <HardDrive className="h-5 w-5 text-purple-500" />
                  <div>
                    <p className="text-sm text-gray-600">Tamaño Total</p>
                    <p className="text-2xl font-bold">{formatSize(stats.totalSize)}</p>
                  </div>
                </div>
              </Card>
              
              <Card className="p-4">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-green-500" />
                  <div>
                    <p className="text-sm text-gray-600">Exitosos</p>
                    <p className="text-2xl font-bold">{stats.completedBackups}</p>
                  </div>
                </div>
              </Card>
              
              <Card className="p-4">
                <div className="flex items-center gap-2">
                  <XCircle className="h-5 w-5 text-red-500" />
                  <div>
                    <p className="text-sm text-gray-600">Fallidos</p>
                    <p className="text-2xl font-bold">{stats.failedBackups}</p>
                  </div>
                </div>
              </Card>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="p-4">
                <h4 className="font-medium mb-3">Información General</h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Último respaldo:</span>
                    <span className="text-sm">
                      {stats.lastBackup ? new Date(stats.lastBackup).toLocaleString() : 'Nunca'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Próximo programado:</span>
                    <span className="text-sm">
                      {stats.nextScheduledBackup ? new Date(stats.nextScheduledBackup).toLocaleString() : 'No programado'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Tamaño promedio:</span>
                    <span className="text-sm">{formatSize(stats.averageSize)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Ratio compresión:</span>
                    <span className="text-sm">{Math.round(stats.compressionRatio * 100)}%</span>
                  </div>
                </div>
              </Card>

              <Card className="p-4">
                <h4 className="font-medium mb-3">Estado del Sistema</h4>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Respaldos Activos</span>
                    <Badge variant="default">{schedules.filter(s => s.enabled).length} de {schedules.length}</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Tasa de Éxito</span>
                    <Badge variant="secondary">
                      {stats.totalBackups > 0 ? Math.round((stats.completedBackups / stats.totalBackups) * 100) : 0}%
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Estado del Servicio</span>
                    <Badge variant={isBackupRunning ? "default" : "secondary"}>
                      {isBackupRunning ? 'En Ejecución' : 'Inactivo'}
                    </Badge>
                  </div>
                </div>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}