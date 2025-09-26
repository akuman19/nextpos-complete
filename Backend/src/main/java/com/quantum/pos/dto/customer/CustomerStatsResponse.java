package com.quantum.pos.dto.customer;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CustomerStatsResponse {
    
    private Long customerId;
    private Long totalOrders;
    private BigDecimal totalSpent;
    private BigDecimal averageOrderValue;
    private LocalDateTime lastOrderDate;
    private LocalDateTime firstOrderDate;
    
    // Estadísticas adicionales calculadas
    private Integer daysSinceLastOrder;
    private Integer daysSinceFirstOrder;
    private String customerSegment; // VIP, Regular, New, etc.
    
    // Método para calcular días desde la última orden
    public Integer calculateDaysSinceLastOrder() {
        if (lastOrderDate == null) {
            return null;
        }
        return (int) java.time.Duration.between(lastOrderDate, LocalDateTime.now()).toDays();
    }
    
    // Método para calcular días desde la primera orden
    public Integer calculateDaysSinceFirstOrder() {
        if (firstOrderDate == null) {
            return null;
        }
        return (int) java.time.Duration.between(firstOrderDate, LocalDateTime.now()).toDays();
    }
    
    // Método para determinar el segmento del cliente
    public String determineCustomerSegment() {
        if (totalOrders == null || totalSpent == null) {
            return "NUEVO";
        }
        
        // Lógica de segmentación basada en órdenes y gasto total
        if (totalSpent.compareTo(new BigDecimal("10000")) >= 0 && totalOrders >= 20) {
            return "VIP";
        } else if (totalSpent.compareTo(new BigDecimal("5000")) >= 0 && totalOrders >= 10) {
            return "PREMIUM";
        } else if (totalOrders >= 5) {
            return "REGULAR";
        } else {
            return "NUEVO";
        }
    }
    
    // Método para verificar si es un cliente activo (compró en los últimos 90 días)
    public boolean isActiveCustomer() {
        if (lastOrderDate == null) {
            return false;
        }
        return calculateDaysSinceLastOrder() <= 90;
    }
    
    // Método para verificar si es un cliente en riesgo (no compra hace más de 180 días)
    public boolean isAtRiskCustomer() {
        if (lastOrderDate == null) {
            return totalOrders != null && totalOrders > 0; // Cliente que compró pero hace mucho tiempo
        }
        return calculateDaysSinceLastOrder() > 180;
    }
}