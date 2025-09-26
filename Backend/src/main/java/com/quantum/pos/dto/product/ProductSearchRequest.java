package com.quantum.pos.dto.product;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ProductSearchRequest {
    
    private String query;
    private String search; // Alias para query para compatibilidad
    private String sku;
    private String barcode;
    private Long categoryId;
    private String brand;
    private List<String> tags;
    
    // Filtros de precio
    private BigDecimal minPrice;
    private BigDecimal maxPrice;
    
    // Filtros de stock
    private Integer minStock;
    private Integer maxStock;
    private Boolean inStock; // true para productos en stock
    private Boolean lowStock; // true para productos con stock bajo
    private Boolean outOfStock; // true para productos sin stock
    
    // Estados del producto
    private Boolean active;
    private Boolean trackStock;
    private Boolean allowBackorder;
    private Boolean taxable;
    private Boolean isDigital;
    private Boolean requiresShipping;
    
    // Ordenamiento
    private SortBy sortBy = SortBy.NAME;
    private SortDirection sortDirection = SortDirection.ASC;
    
    // Paginación
    private Integer page = 0;
    private Integer size = 20;
    
    public enum SortBy {
        ID("id"),
        NAME("name"),
        SKU("sku"),
        PRICE("price"),
        COST("cost"),
        STOCK("currentStock"),
        CREATED_DATE("createdDate"),
        UPDATED_DATE("updatedDate"),
        PROFIT_MARGIN("profitMargin"),
        CATEGORY("category.name");
        
        private final String field;
        
        SortBy(String field) {
            this.field = field;
        }
        
        public String getField() {
            return field;
        }
    }
    
    public enum SortDirection {
        ASC, DESC
    }
    
    // Método de utilidad para verificar si es una búsqueda de productos con stock bajo
    public boolean isLowStockSearch() {
        return Boolean.TRUE.equals(lowStock);
    }
    
    // Método de utilidad para verificar si es una búsqueda de productos sin stock
    public boolean isOutOfStockSearch() {
        return Boolean.TRUE.equals(outOfStock);
    }
    
    // Método de utilidad para verificar si hay filtros de precio
    public boolean hasPriceFilter() {
        return minPrice != null || maxPrice != null;
    }
    
    // Método de utilidad para verificar si hay filtros de stock
    public boolean hasStockFilter() {
        return minStock != null || maxStock != null || lowStock != null || outOfStock != null;
    }
}