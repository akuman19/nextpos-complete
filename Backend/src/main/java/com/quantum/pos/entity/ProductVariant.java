package com.quantum.pos.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.EqualsAndHashCode;

import java.math.BigDecimal;

@Entity
@Table(name = "product_variants")
@Data
@EqualsAndHashCode(callSuper = true)
public class ProductVariant extends BaseEntity {
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;
    
    @Column(name = "name", nullable = false, length = 100)
    private String name; // ej: "Talla", "Color"
    
    @Column(name = "value", nullable = false, length = 100)
    private String value; // ej: "M", "Rojo"
    
    @Column(name = "sku", nullable = false, unique = true, length = 100)
    private String sku;
    
    @Column(name = "barcode", length = 100)
    private String barcode;
    
    @Column(name = "price", nullable = false, precision = 10, scale = 2)
    private BigDecimal price;
    
    @Column(name = "cost", nullable = false, precision = 10, scale = 2)
    private BigDecimal cost;
    
    @Column(name = "stock", nullable = false)
    private Integer stock = 0;
    
    @Column(name = "weight", precision = 8, scale = 3)
    private BigDecimal weight;
    
    @Column(name = "length", precision = 8, scale = 3)
    private BigDecimal length;
    
    @Column(name = "width", precision = 8, scale = 3)
    private BigDecimal width;
    
    @Column(name = "height", precision = 8, scale = 3)
    private BigDecimal height;
    
    @Column(name = "images", columnDefinition = "TEXT")
    private String images; // JSON array of image URLs
}