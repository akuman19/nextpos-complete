package com.quantum.pos.dto.customer;

import com.quantum.pos.entity.Gender;
import jakarta.validation.constraints.*;
import lombok.Data;

import java.time.LocalDate;

@Data
public class CreateCustomerRequest {
    
    @NotBlank(message = "El nombre es requerido")
    @Size(max = 100, message = "El nombre no puede exceder 100 caracteres")
    private String firstName;
    
    @NotBlank(message = "El apellido es requerido")
    @Size(max = 100, message = "El apellido no puede exceder 100 caracteres")
    private String lastName;
    
    @NotBlank(message = "El email es requerido")
    @Email(message = "El formato del email no es válido")
    @Size(max = 255, message = "El email no puede exceder 255 caracteres")
    private String email;
    
    @Pattern(regexp = "^\\+?[1-9]\\d{1,14}$", message = "El formato del teléfono no es válido")
    @Size(max = 20, message = "El teléfono no puede exceder 20 caracteres")
    private String phone;
    
    @Size(max = 500, message = "La dirección no puede exceder 500 caracteres")
    private String address;
    
    @Size(max = 100, message = "La ciudad no puede exceder 100 caracteres")
    private String city;
    
    @Size(max = 100, message = "El estado no puede exceder 100 caracteres")
    private String state;
    
    @Pattern(regexp = "^\\d{5}(?:-\\d{4})?$", message = "El formato del código postal no es válido")
    @Size(max = 20, message = "El código postal no puede exceder 20 caracteres")
    private String zipCode;
    
    @Size(max = 100, message = "El país no puede exceder 100 caracteres")
    private String country;
    
    @Past(message = "La fecha de nacimiento debe ser en el pasado")
    private LocalDate dateOfBirth;
    
    private Gender gender;
    
    @Size(max = 1000, message = "Las notas no pueden exceder 1000 caracteres")
    private String notes;
}