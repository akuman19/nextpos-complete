package com.quantum.pos.dto.product;

import jakarta.validation.constraints.*;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
public class CreateProductRequest {
    
    @NotBlank(message = "El nombre del producto es requerido")
    @Size(max = 200, message = "El nombre no puede exceder 200 caracteres")
    private String name;
    
    @Size(max = 1000, message = "La descripción no puede exceder 1000 caracteres")
    private String description;
    
    @Size(max = 500, message = "La descripción corta no puede exceder 500 caracteres")
    private String shortDescription;
    
    @NotBlank(message = "El SKU es requerido")
    @Size(max = 100, message = "El SKU no puede exceder 100 caracteres")
    @Pattern(regexp = "^[A-Z0-9-_]+$", message = "El SKU solo puede contener letras mayúsculas, números, guiones y guiones bajos")
    private String sku;
    
    @Size(max = 100, message = "El código de barras no puede exceder 100 caracteres")
    private String barcode;
    
    @NotNull(message = "La categoría es requerida")
    private Long categoryId;
    
    @Size(max = 100, message = "La marca no puede exceder 100 caracteres")
    private String brand;
    
    private List<String> tags;
    
    @NotNull(message = "El precio es requerido")
    @DecimalMin(value = "0.01", message = "El precio debe ser mayor a 0")
    @Digits(integer = 8, fraction = 2, message = "El precio debe tener máximo 8 dígitos enteros y 2 decimales")
    private BigDecimal price;
    
    @NotNull(message = "El costo es requerido")
    @DecimalMin(value = "0.00", message = "El costo no puede ser negativo")
    @Digits(integer = 8, fraction = 2, message = "El costo debe tener máximo 8 dígitos enteros y 2 decimales")
    private BigDecimal cost;
    
    @DecimalMin(value = "0.00", message = "El precio mayorista no puede ser negativo")
    @Digits(integer = 8, fraction = 2, message = "El precio mayorista debe tener máximo 8 dígitos enteros y 2 decimales")
    private BigDecimal wholesalePrice;
    
    @DecimalMin(value = "0.00", message = "El precio de comparación no puede ser negativo")
    @Digits(integer = 8, fraction = 2, message = "El precio de comparación debe tener máximo 8 dígitos enteros y 2 decimales")
    private BigDecimal compareAtPrice;
    
    @NotNull(message = "El stock inicial es requerido")
    @Min(value = 0, message = "El stock no puede ser negativo")
    private Integer stock;
    
    @NotNull(message = "El stock mínimo es requerido")
    @Min(value = 0, message = "El stock mínimo no puede ser negativo")
    private Integer minStock;
    
    @Min(value = 0, message = "El stock máximo no puede ser negativo")
    private Integer maxStock;
    
    @NotNull(message = "El punto de reorden es requerido")
    @Min(value = 0, message = "El punto de reorden no puede ser negativo")
    private Integer reorderPoint;
    
    @NotNull(message = "La cantidad de reorden es requerida")
    @Min(value = 1, message = "La cantidad de reorden debe ser mayor a 0")
    private Integer reorderQuantity;
    
    @DecimalMin(value = "0.000", message = "El peso no puede ser negativo")
    @Digits(integer = 5, fraction = 3, message = "El peso debe tener máximo 5 dígitos enteros y 3 decimales")
    private BigDecimal weight;
    
    @DecimalMin(value = "0.000", message = "La longitud no puede ser negativa")
    @Digits(integer = 5, fraction = 3, message = "La longitud debe tener máximo 5 dígitos enteros y 3 decimales")
    private BigDecimal length;
    
    @DecimalMin(value = "0.000", message = "El ancho no puede ser negativo")
    @Digits(integer = 5, fraction = 3, message = "El ancho debe tener máximo 5 dígitos enteros y 3 decimales")
    private BigDecimal width;
    
    @DecimalMin(value = "0.000", message = "La altura no puede ser negativa")
    @Digits(integer = 5, fraction = 3, message = "La altura debe tener máximo 5 dígitos enteros y 3 decimales")
    private BigDecimal height;
    
    private Boolean trackStock = true;
    private Boolean allowBackorder = false;
    private Boolean taxable = true;
    private Boolean isDigital = false;
    private Boolean requiresShipping = true;
    
    private List<String> images;
    private String thumbnail;
    private String metaTitle;
    private String metaDescription;
    private String searchKeywords;
    
    @AssertTrue(message = "El precio debe ser mayor al costo")
    private boolean isPriceValid() {
        if (price == null || cost == null) {
            return true; // Let @NotNull handle null validation
        }
        return price.compareTo(cost) > 0;
    }
    
    @AssertTrue(message = "El stock máximo debe ser mayor al mínimo")
    private boolean isStockRangeValid() {
        if (maxStock == null || minStock == null) {
            return true;
        }
        return maxStock >= minStock;
    }
}