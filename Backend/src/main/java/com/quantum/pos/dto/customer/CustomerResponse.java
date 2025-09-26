package com.quantum.pos.dto.customer;

import com.quantum.pos.entity.Gender;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CustomerResponse {
    
    private Long id;
    private String firstName;
    private String lastName;
    private String email;
    private String phone;
    private String address;
    private String city;
    private String state;
    private String zipCode;
    private String country;
    private LocalDate dateOfBirth;
    private Gender gender;
    private String notes;
    private Boolean active;
    private LocalDateTime createdDate;
    private LocalDateTime updatedDate;
    
    // Computed properties
    public String getFullName() {
        return firstName + " " + lastName;
    }
    
    public String getDisplayName() {
        if (firstName != null && lastName != null) {
            return firstName + " " + lastName;
        } else if (firstName != null) {
            return firstName;
        } else if (lastName != null) {
            return lastName;
        }
        return email;
    }
    
    public String getFullAddress() {
        StringBuilder addressBuilder = new StringBuilder();
        
        if (address != null && !address.trim().isEmpty()) {
            addressBuilder.append(address);
        }
        
        if (city != null && !city.trim().isEmpty()) {
            if (addressBuilder.length() > 0) {
                addressBuilder.append(", ");
            }
            addressBuilder.append(city);
        }
        
        if (state != null && !state.trim().isEmpty()) {
            if (addressBuilder.length() > 0) {
                addressBuilder.append(", ");
            }
            addressBuilder.append(state);
        }
        
        if (zipCode != null && !zipCode.trim().isEmpty()) {
            if (addressBuilder.length() > 0) {
                addressBuilder.append(" ");
            }
            addressBuilder.append(zipCode);
        }
        
        if (country != null && !country.trim().isEmpty()) {
            if (addressBuilder.length() > 0) {
                addressBuilder.append(", ");
            }
            addressBuilder.append(country);
        }
        
        return addressBuilder.toString();
    }
}