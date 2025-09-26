package com.quantum.pos.dto.customer;

import com.quantum.pos.entity.Gender;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CustomerSearchRequest {
    
    private String query; // búsqueda general en nombre, apellido, email, teléfono
    private String email;
    private String phone;
    private String city;
    private String state;
    private String country;
    
    // Filtros adicionales
    private Boolean active;
    private Gender gender;
    
    // Filtros de fecha
    private LocalDateTime createdAfter;
    private LocalDateTime createdBefore;
    
    // Ordenamiento
    private SortBy sortBy = SortBy.FIRST_NAME;
    private SortDirection sortDirection = SortDirection.ASC;
    
    // Paginación
    private Integer page = 0;
    private Integer size = 20;
    
    public enum SortBy {
        ID("id"),
        FIRST_NAME("firstName"),
        LAST_NAME("lastName"),
        EMAIL("email"),
        PHONE("phone"),
        CITY("city"),
        STATE("state"),
        COUNTRY("country"),
        CREATED_DATE("createdDate"),
        UPDATED_DATE("updatedDate");
        
        private final String field;
        
        SortBy(String field) {
            this.field = field;
        }
        
        public String getField() {
            return field;
        }
    }
    
    public enum SortDirection {
        ASC, DESC
    }
    
    // Métodos de utilidad
    public boolean hasQuery() {
        return query != null && !query.trim().isEmpty();
    }
    
    public boolean hasEmailFilter() {
        return email != null && !email.trim().isEmpty();
    }
    
    public boolean hasPhoneFilter() {
        return phone != null && !phone.trim().isEmpty();
    }
    
    public boolean hasLocationFilter() {
        return (city != null && !city.trim().isEmpty()) ||
               (state != null && !state.trim().isEmpty()) ||
               (country != null && !country.trim().isEmpty());
    }
    
    public boolean hasDateFilter() {
        return createdAfter != null || createdBefore != null;
    }
}