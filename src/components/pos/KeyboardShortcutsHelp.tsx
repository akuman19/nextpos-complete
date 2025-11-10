/**
 * Panel de ayuda de atajos de teclado
 * Muestra todos los atajos disponibles en la aplicación
 */

import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../ui/dialog';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Keyboard, Zap, Navigation, ShoppingCart, Package, Users, Settings } from 'lucide-react';

interface ShortcutGroup {
  title: string;
  icon: React.ReactNode;
  shortcuts: Array<{
    keys: string[];
    description: string;
  }>;
}

export function KeyboardShortcutsHelp() {
  const [isOpen, setIsOpen] = useState(false);

  const shortcutGroups: ShortcutGroup[] = [
    {
      title: 'Navegación Global',
      icon: <Navigation className="w-4 h-4" />,
      shortcuts: [
        { keys: ['F1'], description: 'Ir a Dashboard' },
        { keys: ['F2'], description: 'Ir a Ventas' },
        { keys: ['F3'], description: 'Ir a Productos' },
        { keys: ['F4'], description: 'Ir a Clientes' },
        { keys: ['F6'], description: 'Ir a Reportes' },
        { keys: ['F7'], description: 'Ir a Caja' },
        { keys: ['F8'], description: 'Ir a Configuración' },
        { keys: ['Alt', 'U'], description: 'Ir a Usuarios' },
        { keys: ['Alt', 'S'], description: 'Ir a Proveedores' },
        { keys: ['Alt', 'R'], description: 'Ir a Créditos' },
        { keys: ['Alt', 'A'], description: 'Ir a Auditoría' },
        { keys: ['Alt', 'I'], description: 'Ir a Recepción' }
      ]
    },
    {
      title: 'Acciones Rápidas',
      icon: <Zap className="w-4 h-4" />,
      shortcuts: [
        { keys: ['Ctrl', 'N'], description: 'Nueva venta' },
        { keys: ['Ctrl', 'P'], description: 'Nuevo producto' },
        { keys: ['Ctrl', 'C'], description: 'Nuevo cliente' },
        { keys: ['Ctrl', 'B'], description: 'Buscar (Buscador global)' },
        { keys: ['Ctrl', 'H'], description: 'Mostrar esta ayuda' },
        { keys: ['Esc'], description: 'Cancelar / Cerrar diálogo' }
      ]
    },
    {
      title: 'Módulo de Ventas',
      icon: <ShoppingCart className="w-4 h-4" />,
      shortcuts: [
        { keys: ['Ctrl', '+'], description: 'Agregar producto' },
        { keys: ['Ctrl', '-'], description: 'Eliminar producto' },
        { keys: ['Ctrl', 'Delete'], description: 'Limpiar carrito' },
        { keys: ['Ctrl', 'Enter'], description: 'Procesar pago' },
        { keys: ['Ctrl', 'F'], description: 'Buscar producto' },
        { keys: ['Ctrl', 'Shift', 'B'], description: 'Escanear código de barras' },
        { keys: ['Ctrl', 'Q'], description: 'Cambiar cantidad' },
        { keys: ['F9'], description: 'Aplicar descuento' },
        { keys: ['F10'], description: 'Cambiar método de pago' },
        { keys: ['F11'], description: 'Agregar cliente' },
        { keys: ['F12'], description: 'Imprimir ticket' }
      ]
    },
    {
      title: 'Módulo de Productos',
      icon: <Package className="w-4 h-4" />,
      shortcuts: [
        { keys: ['Insert'], description: 'Nuevo producto' },
        { keys: ['Ctrl', 'E'], description: 'Editar producto seleccionado' },
        { keys: ['Delete'], description: 'Eliminar producto seleccionado' },
        { keys: ['Ctrl', 'F'], description: 'Buscar productos' },
        { keys: ['Ctrl', 'L'], description: 'Filtrar productos' },
        { keys: ['Ctrl', 'I'], description: 'Importar productos' },
        { keys: ['Ctrl', 'X'], description: 'Exportar productos' }
      ]
    },
    {
      title: 'Módulo de Usuarios',
      icon: <Users className="w-4 h-4" />,
      shortcuts: [
        { keys: ['Insert'], description: 'Nuevo usuario' },
        { keys: ['Ctrl', 'E'], description: 'Editar usuario seleccionado' },
        { keys: ['Delete'], description: 'Eliminar usuario seleccionado' },
        { keys: ['Ctrl', 'F'], description: 'Buscar usuarios' },
        { keys: ['Ctrl', 'R'], description: 'Filtrar por rol' }
      ]
    },
    {
      title: 'Atajos Numéricos (Alt + Número)',
      icon: <Keyboard className="w-4 h-4" />,
      shortcuts: [
        { keys: ['Alt', '1'], description: 'Acción personalizada 1' },
        { keys: ['Alt', '2'], description: 'Acción personalizada 2' },
        { keys: ['Alt', '3'], description: 'Acción personalizada 3' },
        { keys: ['Alt', '4'], description: 'Acción personalizada 4' },
        { keys: ['Alt', '5'], description: 'Acción personalizada 5' },
        { keys: ['Alt', '6'], description: 'Acción personalizada 6' },
        { keys: ['Alt', '7'], description: 'Acción personalizada 7' },
        { keys: ['Alt', '8'], description: 'Acción personalizada 8' },
        { keys: ['Alt', '9'], description: 'Acción personalizada 9' }
      ]
    }
  ];

  const renderKey = (key: string) => {
    return (
      <Badge
        variant="outline"
        className="px-2 py-1 font-mono text-xs bg-muted hover:bg-muted"
      >
        {key}
      </Badge>
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Keyboard className="w-4 h-4" />
          Atajos de Teclado
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Keyboard className="w-5 h-5" />
            Atajos de Teclado - NextPOS
          </DialogTitle>
          <DialogDescription>
            Usa estos atajos para navegar y trabajar más rápido en el sistema
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="navigation" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="navigation">Navegación</TabsTrigger>
            <TabsTrigger value="actions">Acciones</TabsTrigger>
            <TabsTrigger value="modules">Módulos</TabsTrigger>
          </TabsList>

          <TabsContent value="navigation" className="space-y-4">
            {shortcutGroups.slice(0, 1).map((group, idx) => (
              <Card key={idx}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    {group.icon}
                    {group.title}
                  </CardTitle>
                  <CardDescription>
                    Teclas de función para navegación rápida
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-2">
                    {group.shortcuts.map((shortcut, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between p-2 rounded hover:bg-muted/50"
                      >
                        <span className="text-sm">{shortcut.description}</span>
                        <div className="flex gap-1">
                          {shortcut.keys.map((key, j) => (
                            <React.Fragment key={j}>
                              {j > 0 && <span className="text-muted-foreground mx-1">+</span>}
                              {renderKey(key)}
                            </React.Fragment>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          <TabsContent value="actions" className="space-y-4">
            {shortcutGroups.slice(1, 2).map((group, idx) => (
              <Card key={idx}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    {group.icon}
                    {group.title}
                  </CardTitle>
                  <CardDescription>
                    Combinaciones para acciones comunes
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-2">
                    {group.shortcuts.map((shortcut, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between p-2 rounded hover:bg-muted/50"
                      >
                        <span className="text-sm">{shortcut.description}</span>
                        <div className="flex gap-1">
                          {shortcut.keys.map((key, j) => (
                            <React.Fragment key={j}>
                              {j > 0 && <span className="text-muted-foreground mx-1">+</span>}
                              {renderKey(key)}
                            </React.Fragment>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}

            {shortcutGroups.slice(5, 6).map((group, idx) => (
              <Card key={idx}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    {group.icon}
                    {group.title}
                  </CardTitle>
                  <CardDescription>
                    Atajos configurables para acciones frecuentes
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-2">
                    {group.shortcuts.map((shortcut, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between p-2 rounded hover:bg-muted/50"
                      >
                        <span className="text-sm text-muted-foreground">{shortcut.description}</span>
                        <div className="flex gap-1">
                          {shortcut.keys.map((key, j) => (
                            <React.Fragment key={j}>
                              {j > 0 && <span className="text-muted-foreground mx-1">+</span>}
                              {renderKey(key)}
                            </React.Fragment>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          <TabsContent value="modules" className="space-y-4">
            {shortcutGroups.slice(2, 5).map((group, idx) => (
              <Card key={idx}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    {group.icon}
                    {group.title}
                  </CardTitle>
                  <CardDescription>
                    Atajos específicos para este módulo
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-2">
                    {group.shortcuts.map((shortcut, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between p-2 rounded hover:bg-muted/50"
                      >
                        <span className="text-sm">{shortcut.description}</span>
                        <div className="flex gap-1">
                          {shortcut.keys.map((key, j) => (
                            <React.Fragment key={j}>
                              {j > 0 && <span className="text-muted-foreground mx-1">+</span>}
                              {renderKey(key)}
                            </React.Fragment>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </TabsContent>
        </Tabs>

        <div className="flex items-center gap-2 p-4 bg-muted rounded-lg">
          <Keyboard className="w-5 h-5 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            <strong>Tip:</strong> Presiona <Badge variant="outline" className="mx-1">Ctrl</Badge> + 
            <Badge variant="outline" className="mx-1">H</Badge> en cualquier momento para ver esta ayuda
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Componente compacto para mostrar en el footer o header
export function KeyboardShortcutIndicator() {
  return (
    <div className="flex items-center gap-2 text-xs text-muted-foreground">
      <Keyboard className="w-3 h-3" />
      <span className="hidden md:inline">
        Presiona <kbd className="px-1 py-0.5 bg-muted rounded">Ctrl+H</kbd> para atajos
      </span>
    </div>
  );
}
