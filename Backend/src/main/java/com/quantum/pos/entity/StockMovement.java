package com.quantum.pos.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.EqualsAndHashCode;

import java.math.BigDecimal;

@Entity
@Table(name = "stock_movements")
@Data
@EqualsAndHashCode(callSuper = true)
public class StockMovement extends BaseEntity {
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "variant_id")
    private ProductVariant variant;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "batch_id")
    private ProductBatch batch;
    
    @Enumerated(EnumType.STRING)
    @Column(name = "type", nullable = false)
    private MovementType type;
    
    @Column(name = "quantity", nullable = false)
    private Integer quantity;
    
    @Column(name = "reason", nullable = false, length = 200)
    private String reason;
    
    @Column(name = "order_id")
    private Long orderId; // Sale ID
    
    @Column(name = "purchase_order_id")
    private Long purchaseOrderId;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;
    
    @Column(name = "cost_per_unit", precision = 10, scale = 2)
    private BigDecimal costPerUnit;
    
    @Column(name = "total_cost", precision = 10, scale = 2)
    private BigDecimal totalCost;
    
    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;
    
    public enum MovementType {
        IN, OUT, ADJUSTMENT, TRANSFER, RETURN, DAMAGE
    }
}