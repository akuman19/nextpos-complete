package com.quantum.pos.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.EqualsAndHashCode;

import java.math.BigDecimal;
import java.util.Set;

@Entity
@Table(name = "products")
@Data
@EqualsAndHashCode(callSuper = true)
public class Product extends BaseEntity {
    
    @Column(name = "name", nullable = false, length = 200)
    private String name;
    
    @Column(name = "description", columnDefinition = "TEXT")
    private String description;
    
    @Column(name = "short_description", length = 500)
    private String shortDescription;
    
    @Column(name = "sku", nullable = false, unique = true, length = 100)
    private String sku;
    
    @Column(name = "barcode", length = 100)
    private String barcode;
    
    @Column(name = "qr_code", length = 200)
    private String qrCode;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id", nullable = false)
    private Category category;
    
    @Column(name = "brand", length = 100)
    private String brand;
    
    @Column(name = "tags", length = 500)
    private String tags; // Stored as comma-separated values
    
    @Column(name = "price", nullable = false, precision = 10, scale = 2)
    private BigDecimal price;
    
    @Column(name = "cost", nullable = false, precision = 10, scale = 2)
    private BigDecimal cost;
    
    @Column(name = "wholesale_price", precision = 10, scale = 2)
    private BigDecimal wholesalePrice;
    
    @Column(name = "compare_at_price", precision = 10, scale = 2)
    private BigDecimal compareAtPrice;
    
    @Column(name = "profit_margin", precision = 5, scale = 2)
    private BigDecimal profitMargin;
    
    @Column(name = "stock", nullable = false)
    private Integer stock = 0;
    
    @Column(name = "min_stock", nullable = false)
    private Integer minStock = 0;
    
    @Column(name = "max_stock")
    private Integer maxStock;
    
    @Column(name = "reorder_point", nullable = false)
    private Integer reorderPoint = 0;
    
    @Column(name = "reorder_quantity", nullable = false)
    private Integer reorderQuantity = 0;
    
    @Column(name = "reserved_stock", nullable = false)
    private Integer reservedStock = 0;
    
    @Column(name = "weight", precision = 8, scale = 3)
    private BigDecimal weight;
    
    @Column(name = "length", precision = 8, scale = 3)
    private BigDecimal length;
    
    @Column(name = "width", precision = 8, scale = 3)
    private BigDecimal width;
    
    @Column(name = "height", precision = 8, scale = 3)
    private BigDecimal height;
    
    @Column(name = "track_stock", nullable = false)
    private Boolean trackStock = true;
    
    @Column(name = "allow_backorder", nullable = false)
    private Boolean allowBackorder = false;
    
    @Column(name = "taxable", nullable = false)
    private Boolean taxable = true;
    
    @Column(name = "is_digital", nullable = false)
    private Boolean isDigital = false;
    
    @Column(name = "requires_shipping", nullable = false)
    private Boolean requiresShipping = true;
    
    @Column(name = "has_variants", nullable = false)
    private Boolean hasVariants = false;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "supplier_id")
    private Supplier supplier;
    
    @Column(name = "track_batches", nullable = false)
    private Boolean trackBatches = false;
    
    @Column(name = "images", columnDefinition = "TEXT")
    private String images; // JSON array of image URLs
    
    @Column(name = "thumbnail")
    private String thumbnail;
    
    @Column(name = "meta_title", length = 200)
    private String metaTitle;
    
    @Column(name = "meta_description", length = 500)
    private String metaDescription;
    
    @Column(name = "search_keywords", length = 500)
    private String searchKeywords;
    
    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    private ProductStatus status = ProductStatus.ACTIVE;
    
    @Column(name = "is_visible", nullable = false)
    private Boolean isVisible = true;
    
    @Column(name = "is_featured", nullable = false)
    private Boolean isFeatured = false;
    
    @Column(name = "allow_reviews", nullable = false)
    private Boolean allowReviews = true;
    
    @Column(name = "view_count", nullable = false)
    private Long viewCount = 0L;
    
    @Column(name = "sales_count", nullable = false)
    private Long salesCount = 0L;
    
    @Column(name = "average_rating", precision = 3, scale = 2)
    private BigDecimal averageRating;
    
    @Column(name = "review_count", nullable = false)
    private Long reviewCount = 0L;
    
    @OneToMany(mappedBy = "product", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private Set<ProductVariant> variants;
    
    @OneToMany(mappedBy = "product", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private Set<ProductBatch> batches;
    
    @OneToMany(mappedBy = "product", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private Set<StockMovement> stockMovements;
    
    public Integer getAvailableStock() {
        return stock - reservedStock;
    }
    
    public enum ProductStatus {
        ACTIVE, INACTIVE, DRAFT, ARCHIVED
    }
}