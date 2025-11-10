import React, { useState, useEffect } from 'react';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { 
  Activity, 
  Shield, 
  CheckCircle, 
  AlertTriangle, 
  Database,
  Eye,
  EyeOff
} from 'lucide-react';
import { auditService, AuditStats } from '@/services/auditService';

const AuditStatusIndicator: React.FC = () => {
  const [stats, setStats] = useState<AuditStats | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [realTimeActive, setRealTimeActive] = useState(true);

  useEffect(() => {
    const loadStats = async () => {
      try {
        const auditStats = await auditService.getStats('today');
        setStats(auditStats);
      } catch (error) {
        console.error('Error loading audit stats:', error);
      }
    };

    loadStats();

    // Actualizar stats cada 30 segundos si el tiempo real está activo
    const interval = setInterval(() => {
      if (realTimeActive) {
        loadStats();
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [realTimeActive]);

  if (!isVisible) {
    return (
      <div className="fixed bottom-4 left-4 z-50">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsVisible(true)}
          className="bg-white/90 backdrop-blur-sm border-gray-200 hover:bg-gray-50"
        >
          <Shield className="w-4 h-4 mr-2" />
          Auditoría
        </Button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-4 left-4 z-50">
      <Card className="w-80 bg-white/95 backdrop-blur-sm border-gray-200 shadow-lg">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              <Shield className="w-5 h-5 text-blue-600" />
              <span className="font-semibold text-gray-900">Sistema de Auditoría</span>
            </div>
            <div className="flex items-center space-x-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setRealTimeActive(!realTimeActive)}
                className="p-1"
              >
                {realTimeActive ? (
                  <Eye className="w-4 h-4 text-green-600" />
                ) : (
                  <EyeOff className="w-4 h-4 text-gray-400" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsVisible(false)}
                className="p-1"
              >
                ×
              </Button>
            </div>
          </div>

          {stats && (
            <div className="space-y-3">
              {/* Estado en tiempo real */}
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${realTimeActive ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`} />
                <span className="text-sm text-gray-600">
                  {realTimeActive ? 'Monitoreo activo' : 'Monitoreo pausado'}
                </span>
              </div>

              {/* Estadísticas rápidas */}
              <div className="grid grid-cols-2 gap-3">
                <div className="text-center">
                  <div className="flex items-center justify-center mb-1">
                    <Activity className="w-4 h-4 text-blue-600 mr-1" />
                    <span className="text-lg font-bold text-blue-600">
                      {stats.todayEvents}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600">Eventos Hoy</p>
                </div>

                <div className="text-center">
                  <div className="flex items-center justify-center mb-1">
                    <Database className="w-4 h-4 text-gray-600 mr-1" />
                    <span className="text-lg font-bold text-gray-600">
                      {stats.totalEvents}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600">Total</p>
                </div>
              </div>

              {/* Alertas */}
              <div className="space-y-1">
                {stats.criticalEvents > 0 && (
                  <div className="flex items-center space-x-2">
                    <AlertTriangle className="w-4 h-4 text-red-500" />
                    <span className="text-sm text-red-600">
                      {stats.criticalEvents} eventos críticos
                    </span>
                  </div>
                )}
                
                {stats.errorEvents > 0 && (
                  <div className="flex items-center space-x-2">
                    <AlertTriangle className="w-4 h-4 text-orange-500" />
                    <span className="text-sm text-orange-600">
                      {stats.errorEvents} errores registrados
                    </span>
                  </div>
                )}

                {stats.criticalEvents === 0 && stats.errorEvents === 0 && (
                  <div className="flex items-center space-x-2">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span className="text-sm text-green-600">
                      Sistema funcionando correctamente
                    </span>
                  </div>
                )}
              </div>

              {/* Score de cumplimiento */}
              <div className="space-y-1">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-gray-600">Cumplimiento</span>
                  <Badge 
                    variant={stats.complianceScore > 80 ? "default" : 
                            stats.complianceScore > 60 ? "secondary" : "destructive"}
                    className="text-xs"
                  >
                    {Math.round(stats.complianceScore)}%
                  </Badge>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${
                      stats.complianceScore > 80 ? 'bg-green-500' :
                      stats.complianceScore > 60 ? 'bg-yellow-500' : 'bg-red-500'
                    }`}
                    style={{ width: `${stats.complianceScore}%` }}
                  />
                </div>
              </div>

              {/* Módulo más activo */}
              {stats.mostActiveModule && (
                <div className="text-center pt-2 border-t">
                  <p className="text-xs text-gray-600">Módulo más activo:</p>
                  <Badge variant="outline" className="text-xs mt-1">
                    {stats.mostActiveModule}
                  </Badge>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AuditStatusIndicator;