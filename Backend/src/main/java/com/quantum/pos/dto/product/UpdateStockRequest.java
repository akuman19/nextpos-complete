package com.quantum.pos.dto.product;

import lombok.Data;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

/**
 * DTO para actualizar stock de un producto
 */
@Data
public class UpdateStockRequest {

    @NotNull(message = "La cantidad es requerida")
    @Positive(message = "La cantidad debe ser positiva")
    private Integer quantity;
    
    @NotNull(message = "El nuevo stock es requerido")
    @Positive(message = "El nuevo stock debe ser positivo")
    private Integer newStock;

    private String reason;

    private String notes;

    public UpdateStockRequest() {}

    public UpdateStockRequest(Integer quantity, Integer newStock, String reason) {
        this.quantity = quantity;
        this.newStock = newStock;
        this.reason = reason;
    }

    public UpdateStockRequest(Integer quantity, Integer newStock, String reason, String notes) {
        this.quantity = quantity;
        this.newStock = newStock;
        this.reason = reason;
        this.notes = notes;
    }
}