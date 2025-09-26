package com.quantum.pos.dto.auth;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class RefreshTokenRequest {
    
    @NotBlank(message = "El token de actualización es requerido")
    private String refreshToken;
}