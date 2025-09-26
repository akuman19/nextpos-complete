package com.quantum.pos.dto.auth;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class AuthResponse {
    
    private String token;
    private String refreshToken;
    private String type;
    private UserResponse user;
    private long expiresIn;
}