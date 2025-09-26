package com.quantum.pos.dto.product;

import lombok.Data;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.NotBlank;
import com.quantum.pos.entity.StockMovement;

/**
 * DTO para ajustar stock de un producto (puede ser positivo o negativo)
 */
@Data
public class AdjustStockRequest {

    @NotNull(message = "La cantidad de ajuste es requerida")
    private Integer quantity;

    @NotNull(message = "El tipo de movimiento es requerido")
    private StockMovement.MovementType movementType;

    @NotBlank(message = "La razón del ajuste es requerida")
    private String reason;

    private String notes;

    public AdjustStockRequest() {}

    public AdjustStockRequest(Integer quantity, StockMovement.MovementType movementType, String reason) {
        this.quantity = quantity;
        this.movementType = movementType;
        this.reason = reason;
    }

    public AdjustStockRequest(Integer quantity, StockMovement.MovementType movementType, String reason, String notes) {
        this.quantity = quantity;
        this.movementType = movementType;
        this.reason = reason;
        this.notes = notes;
    }
}