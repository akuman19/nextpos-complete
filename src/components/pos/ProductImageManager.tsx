import React, { useState, useRef, useCallback } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Upload,
  Image as ImageIcon,
  X,
  Plus,
  Camera,
  Link,
  Download,
  Eye,
  MoreHorizontal,
  Star,
  Copy,
  Trash2,
  Edit3,
  Crop,
  RotateCw,
  ZoomIn
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ProductImage {
  id: string;
  url: string;
  name: string;
  size: number;
  type: string;
  isPrimary: boolean;
  alt?: string;
  description?: string;
  uploadedAt: Date;
}

interface ProductImageManagerProps {
  productId: string;
  images: ProductImage[];
  onImagesChange: (images: ProductImage[]) => void;
  maxImages?: number;
  maxFileSize?: number; // en MB
  allowedTypes?: string[];
}

export function ProductImageManager({
  productId,
  images = [],
  onImagesChange,
  maxImages = 10,
  maxFileSize = 5,
  allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
}: ProductImageManagerProps) {
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [imageDialog, setImageDialog] = useState<{ open: boolean; image?: ProductImage }>({ open: false });
  const [urlDialog, setUrlDialog] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  // Subir archivos
  const handleFileUpload = useCallback(async (files: FileList) => {
    if (images.length + files.length > maxImages) {
      toast({
        title: "Límite excedido",
        description: `Máximo ${maxImages} imágenes permitidas`,
        variant: "destructive"
      });
      return;
    }

    setUploading(true);
    const newImages: ProductImage[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      
      // Validar tipo
      if (!allowedTypes.includes(file.type)) {
        toast({
          title: "Tipo de archivo no válido",
          description: `${file.name} no es un tipo de imagen válido`,
          variant: "destructive"
        });
        continue;
      }

      // Validar tamaño
      if (file.size > maxFileSize * 1024 * 1024) {
        toast({
          title: "Archivo muy grande",
          description: `${file.name} excede el límite de ${maxFileSize}MB`,
          variant: "destructive"
        });
        continue;
      }

      try {
        // Simular subida de archivo (en producción sería una llamada a API)
        const url = URL.createObjectURL(file);
        
        const newImage: ProductImage = {
          id: `img-${Date.now()}-${i}`,
          url,
          name: file.name,
          size: file.size,
          type: file.type,
          isPrimary: images.length === 0 && newImages.length === 0, // Primera imagen es primaria
          uploadedAt: new Date()
        };

        newImages.push(newImage);
      } catch (error) {
        toast({
          title: "Error al subir",
          description: `No se pudo subir ${file.name}`,
          variant: "destructive"
        });
      }
    }

    if (newImages.length > 0) {
      onImagesChange([...images, ...newImages]);
      toast({
        title: "Imágenes subidas",
        description: `${newImages.length} imagen(es) agregada(s) exitosamente`
      });
    }

    setUploading(false);
  }, [images, maxImages, maxFileSize, allowedTypes, onImagesChange, toast]);

  // Drag and drop
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileUpload(files);
    }
  }, [handleFileUpload]);

  // Agregar imagen por URL
  const handleAddUrl = () => {
    if (!imageUrl.trim()) return;

    try {
      new URL(imageUrl); // Validar URL
      
      const newImage: ProductImage = {
        id: `img-url-${Date.now()}`,
        url: imageUrl,
        name: `Imagen desde URL`,
        size: 0,
        type: 'image/url',
        isPrimary: images.length === 0,
        uploadedAt: new Date()
      };

      onImagesChange([...images, newImage]);
      setImageUrl("");
      setUrlDialog(false);
      
      toast({
        title: "Imagen agregada",
        description: "Imagen desde URL agregada exitosamente"
      });
    } catch {
      toast({
        title: "URL inválida",
        description: "Por favor ingresa una URL válida",
        variant: "destructive"
      });
    }
  };

  // Eliminar imagen
  const handleDeleteImage = (imageId: string) => {
    const updatedImages = images.filter(img => img.id !== imageId);
    
    // Si eliminamos la imagen primaria, hacer la primera imagen como primaria
    if (updatedImages.length > 0 && !updatedImages.some(img => img.isPrimary)) {
      updatedImages[0].isPrimary = true;
    }
    
    onImagesChange(updatedImages);
    
    toast({
      title: "Imagen eliminada",
      description: "La imagen ha sido eliminada exitosamente"
    });
  };

  // Establecer imagen primaria
  const handleSetPrimary = (imageId: string) => {
    const updatedImages = images.map(img => ({
      ...img,
      isPrimary: img.id === imageId
    }));
    
    onImagesChange(updatedImages);
    
    toast({
      title: "Imagen primaria establecida",
      description: "Esta imagen se mostrará como principal"
    });
  };

  // Copiar URL
  const handleCopyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    toast({
      title: "URL copiada",
      description: "La URL de la imagen ha sido copiada al portapapeles"
    });
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Imágenes del Producto</h3>
          <p className="text-sm text-muted-foreground">
            Gestiona las imágenes del producto. Máximo {maxImages} imágenes, {maxFileSize}MB por imagen.
          </p>
        </div>
        <div className="flex space-x-2">
          <Dialog open={urlDialog} onOpenChange={setUrlDialog}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="glass">
                <Link className="w-4 h-4 mr-2" />
                URL
              </Button>
            </DialogTrigger>
          </Dialog>
          <Button
            onClick={() => fileInputRef.current?.click()}
            size="sm"
            className="gradient-primary"
            disabled={uploading || images.length >= maxImages}
          >
            <Upload className="w-4 h-4 mr-2" />
            {uploading ? 'Subiendo...' : 'Subir'}
          </Button>
        </div>
      </div>

      {/* Upload Area */}
      <div
        className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
          dragOver ? 'border-primary bg-primary/5' : 'border-muted-foreground/25'
        }`}
        onDrop={handleDrop}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
      >
        <ImageIcon className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
        <div className="space-y-2">
          <p className="text-lg font-medium">
            Arrastra imágenes aquí o{' '}
            <button
              onClick={() => fileInputRef.current?.click()}
              className="text-primary hover:underline"
            >
              haz clic para seleccionar
            </button>
          </p>
          <p className="text-sm text-muted-foreground">
            PNG, JPG, WebP o GIF hasta {maxFileSize}MB
          </p>
          <p className="text-xs text-muted-foreground">
            {images.length} / {maxImages} imágenes
          </p>
        </div>
      </div>

      {/* Images Grid */}
      {images.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {images.map((image) => (
            <Card key={image.id} className="glass overflow-hidden group">
              <div className="relative aspect-square">
                <img
                  src={image.url}
                  alt={image.alt || image.name}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.src = '/placeholder.svg';
                  }}
                />
                
                {/* Overlay con acciones */}
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <div className="flex space-x-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setImageDialog({ open: true, image })}
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button size="sm" variant="secondary">
                          <MoreHorizontal className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent>
                        {!image.isPrimary && (
                          <DropdownMenuItem onClick={() => handleSetPrimary(image.id)}>
                            <Star className="w-4 h-4 mr-2" />
                            Establecer como principal
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem onClick={() => handleCopyUrl(image.url)}>
                          <Copy className="w-4 h-4 mr-2" />
                          Copiar URL
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          onClick={() => handleDeleteImage(image.id)}
                          className="text-destructive"
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Eliminar
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>

                {/* Badge de imagen principal */}
                {image.isPrimary && (
                  <Badge className="absolute top-2 left-2 gradient-primary">
                    <Star className="w-3 h-3 mr-1" />
                    Principal
                  </Badge>
                )}
              </div>
              
              <CardContent className="p-3">
                <p className="text-sm font-medium truncate">{image.name}</p>
                <div className="flex justify-between text-xs text-muted-foreground mt-1">
                  <span>{formatFileSize(image.size)}</span>
                  <span>{image.type.split('/')[1]?.toUpperCase()}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Empty State */}
      {images.length === 0 && (
        <Card className="glass">
          <CardContent className="p-8 text-center">
            <ImageIcon className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-medium mb-2">No hay imágenes</h3>
            <p className="text-muted-foreground mb-4">
              Agrega imágenes para mostrar tu producto de manera atractiva
            </p>
            <Button onClick={() => fileInputRef.current?.click()} className="gradient-primary">
              <Upload className="w-4 h-4 mr-2" />
              Subir primera imagen
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Input file oculto */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={allowedTypes.join(',')}
        onChange={(e) => e.target.files && handleFileUpload(e.target.files)}
        className="hidden"
        aria-label="Seleccionar archivos de imagen"
      />

      {/* Dialog para agregar URL */}
      <Dialog open={urlDialog} onOpenChange={setUrlDialog}>
        <DialogContent className="max-w-md glass">
          <DialogHeader>
            <DialogTitle>Agregar imagen desde URL</DialogTitle>
            <DialogDescription>
              Ingresa la URL de una imagen para agregarla al producto
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="imageUrl">URL de la imagen</Label>
              <Input
                id="imageUrl"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://ejemplo.com/imagen.jpg"
                className="glass"
              />
            </div>
            
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setUrlDialog(false)}>
                Cancelar
              </Button>
              <Button onClick={handleAddUrl} className="gradient-primary">
                Agregar Imagen
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog para vista de imagen */}
      <Dialog open={imageDialog.open} onOpenChange={(open) => setImageDialog({ open })}>
        <DialogContent className="max-w-4xl glass">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              {imageDialog.image?.name}
              {imageDialog.image?.isPrimary && (
                <Badge className="ml-2 gradient-primary">
                  <Star className="w-3 h-3 mr-1" />
                  Principal
                </Badge>
              )}
            </DialogTitle>
          </DialogHeader>
        
        {imageDialog.image && (
          <div className="space-y-4">
            <div className="aspect-video bg-muted rounded-lg overflow-hidden">
              <img
                src={imageDialog.image.url}
                alt={imageDialog.image.alt || imageDialog.image.name}
                className="w-full h-full object-contain"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <Label>Nombre</Label>
                <p className="text-muted-foreground">{imageDialog.image.name}</p>
              </div>
              <div>
                <Label>Tamaño</Label>
                <p className="text-muted-foreground">{formatFileSize(imageDialog.image.size)}</p>
              </div>
              <div>
                <Label>Tipo</Label>
                <p className="text-muted-foreground">{imageDialog.image.type}</p>
              </div>
              <div>
                <Label>Subida</Label>
                <p className="text-muted-foreground">
                  {imageDialog.image.uploadedAt.toLocaleDateString()}
                </p>
              </div>
            </div>
            
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => handleCopyUrl(imageDialog.image!.url)}>
                <Copy className="w-4 h-4 mr-2" />
                Copiar URL
              </Button>
              {!imageDialog.image.isPrimary && (
                <Button 
                  variant="outline" 
                  onClick={() => {
                    handleSetPrimary(imageDialog.image!.id);
                    setImageDialog({ open: false });
                  }}
                >
                  <Star className="w-4 h-4 mr-2" />
                  Establecer como principal
                </Button>
              )}
              <Button 
                variant="destructive" 
                onClick={() => {
                  handleDeleteImage(imageDialog.image!.id);
                  setImageDialog({ open: false });
                }}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Eliminar
              </Button>
            </div>
          </div>
        )}
        </DialogContent>
      </Dialog>
    </div>
  );
}