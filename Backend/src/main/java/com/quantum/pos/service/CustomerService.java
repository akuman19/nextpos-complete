package com.quantum.pos.service;

import com.quantum.pos.dto.customer.*;
import com.quantum.pos.entity.Customer;
import com.quantum.pos.exception.ResourceNotFoundException;
import com.quantum.pos.repository.CustomerRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class CustomerService {

    private final CustomerRepository customerRepository;

    public Page<CustomerResponse> searchCustomers(CustomerSearchRequest request) {
        log.debug("Buscando clientes con parámetros: {}", request);
        
        Specification<Customer> spec = buildSpecification(request);
        
        Sort sort = Sort.by(
            request.getSortDirection() == CustomerSearchRequest.SortDirection.DESC 
                ? Sort.Direction.DESC 
                : Sort.Direction.ASC,
            request.getSortBy().getField()
        );
        
        Pageable pageable = PageRequest.of(request.getPage(), request.getSize(), sort);
        
        Page<Customer> customers = customerRepository.findAll(spec, pageable);
        
        return customers.map(this::convertToResponse);
    }

    public CustomerResponse findById(Long id) {
        log.debug("Buscando cliente por ID: {}", id);
        Customer customer = customerRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Cliente no encontrado con ID: " + id));
        return convertToResponse(customer);
    }

    public CustomerResponse findByEmail(String email) {
        log.debug("Buscando cliente por email: {}", email);
        Customer customer = customerRepository.findByEmail(email)
            .orElseThrow(() -> new ResourceNotFoundException("Cliente no encontrado con email: " + email));
        return convertToResponse(customer);
    }

    public CustomerResponse findByPhone(String phone) {
        log.debug("Buscando cliente por teléfono: {}", phone);
        Customer customer = customerRepository.findByPhone(phone)
            .orElseThrow(() -> new ResourceNotFoundException("Cliente no encontrado con teléfono: " + phone));
        return convertToResponse(customer);
    }

    public CustomerResponse createCustomer(CreateCustomerRequest request) {
        log.info("Creando nuevo cliente: {}", request.getEmail());
        
        // Verificar que el email no existe
        if (customerRepository.existsByEmail(request.getEmail())) {
            throw new IllegalArgumentException("Ya existe un cliente con el email: " + request.getEmail());
        }
        
        // Verificar que el teléfono no existe (si se proporciona)
        if (request.getPhone() != null && customerRepository.existsByPhone(request.getPhone())) {
            throw new IllegalArgumentException("Ya existe un cliente con el teléfono: " + request.getPhone());
        }

        Customer customer = new Customer();
        customer.setFirstName(request.getFirstName());
        customer.setLastName(request.getLastName());
        customer.setEmail(request.getEmail());
        customer.setPhone(request.getPhone());
        customer.setAddress(request.getAddress());
        customer.setCity(request.getCity());
        customer.setState(request.getState());
        customer.setZipCode(request.getZipCode());
        customer.setCountry(request.getCountry());
        customer.setDateOfBirth(request.getDateOfBirth());
        customer.setGender(request.getGender());
        customer.setNotes(request.getNotes());
        customer.setActive(true);
        customer.setCreatedDate(LocalDateTime.now());
        customer.setUpdatedDate(LocalDateTime.now());

        Customer savedCustomer = customerRepository.save(customer);
        log.info("Cliente creado exitosamente con ID: {}", savedCustomer.getId());
        
        return convertToResponse(savedCustomer);
    }

    public CustomerResponse updateCustomer(Long id, UpdateCustomerRequest request) {
        log.info("Actualizando cliente ID: {}", id);
        
        Customer customer = customerRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Cliente no encontrado con ID: " + id));

        // Verificar que el email no existe en otro cliente
        if (!customer.getEmail().equals(request.getEmail()) && 
            customerRepository.existsByEmail(request.getEmail())) {
            throw new IllegalArgumentException("Ya existe otro cliente con el email: " + request.getEmail());
        }
        
        // Verificar que el teléfono no existe en otro cliente (si se proporciona)
        if (request.getPhone() != null && 
            !request.getPhone().equals(customer.getPhone()) && 
            customerRepository.existsByPhone(request.getPhone())) {
            throw new IllegalArgumentException("Ya existe otro cliente con el teléfono: " + request.getPhone());
        }

        customer.setFirstName(request.getFirstName());
        customer.setLastName(request.getLastName());
        customer.setEmail(request.getEmail());
        customer.setPhone(request.getPhone());
        customer.setAddress(request.getAddress());
        customer.setCity(request.getCity());
        customer.setState(request.getState());
        customer.setZipCode(request.getZipCode());
        customer.setCountry(request.getCountry());
        customer.setDateOfBirth(request.getDateOfBirth());
        customer.setGender(request.getGender());
        customer.setNotes(request.getNotes());
        customer.setUpdatedDate(LocalDateTime.now());

        Customer savedCustomer = customerRepository.save(customer);
        log.info("Cliente actualizado exitosamente: {}", savedCustomer.getId());
        
        return convertToResponse(savedCustomer);
    }

    public void deleteCustomer(Long id) {
        log.info("Eliminando cliente ID: {}", id);
        
        Customer customer = customerRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Cliente no encontrado con ID: " + id));

        customerRepository.delete(customer);
        log.info("Cliente eliminado exitosamente: {}", id);
    }

    public void deactivateCustomer(Long id) {
        log.info("Desactivando cliente ID: {}", id);
        
        Customer customer = customerRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Cliente no encontrado con ID: " + id));

        customer.setActive(false);
        customer.setUpdatedDate(LocalDateTime.now());
        customerRepository.save(customer);
        
        log.info("Cliente desactivado exitosamente: {}", id);
    }

    public void activateCustomer(Long id) {
        log.info("Activando cliente ID: {}", id);
        
        Customer customer = customerRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Cliente no encontrado con ID: " + id));

        customer.setActive(true);
        customer.setUpdatedDate(LocalDateTime.now());
        customerRepository.save(customer);
        
        log.info("Cliente activado exitosamente: {}", id);
    }

    @Transactional(readOnly = true)
    public List<CustomerResponse> getTopCustomers(int limit) {
        log.debug("Obteniendo los {} mejores clientes", limit);
        
        Pageable pageable = PageRequest.of(0, limit);
        List<Customer> topCustomers = customerRepository.findTopCustomersByTotalSpent(pageable);
        
        return topCustomers.stream()
            .map(this::convertToResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<CustomerResponse> getRecentCustomers(int limit) {
        log.debug("Obteniendo los {} clientes más recientes", limit);
        
        Pageable pageable = PageRequest.of(0, limit);
        List<Customer> recentCustomers = customerRepository.findRecentCustomers(pageable);
        
        return recentCustomers.stream()
            .map(this::convertToResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public CustomerStatsResponse getCustomerStats(Long customerId) {
        log.debug("Obteniendo estadísticas del cliente ID: {}", customerId);
        
        Customer customer = customerRepository.findById(customerId)
            .orElseThrow(() -> new ResourceNotFoundException("Cliente no encontrado con ID: " + customerId));

        Object stats = customerRepository.getCustomerStats(customerId);
        
        if (stats != null) {
            // Usamos los datos del customer entity directamente
            CustomerStatsResponse response = CustomerStatsResponse.builder()
                .customerId(customerId)
                .totalSpent(customer.getTotalPurchases())
                .totalOrders(customer.getPurchaseCount())
                .lastOrderDate(customer.getLastPurchaseDate())
                .build();
            
            // Calculamos el promedio si es posible
            if (response.getTotalSpent() != null && response.getTotalOrders() != null && response.getTotalOrders() > 0) {
                response.setAverageOrderValue(response.getTotalSpent().divide(
                    new java.math.BigDecimal(response.getTotalOrders()), 
                    2, 
                    java.math.RoundingMode.HALF_UP
                ));
            }
            
            // Determinamos el segmento del cliente
            response.setCustomerSegment(response.determineCustomerSegment());
            
            return response;
        }
        
        return CustomerStatsResponse.builder()
            .customerId(customerId)
            .totalOrders(0L)
            .totalSpent(null)
            .averageOrderValue(null)
            .lastOrderDate(null)
            .customerSegment("NUEVO")
            .build();
    }

    private Specification<Customer> buildSpecification(CustomerSearchRequest request) {
        Specification<Customer> spec = Specification.where(null);

        if (request.getQuery() != null && !request.getQuery().trim().isEmpty()) {
            String query = "%" + request.getQuery().toLowerCase() + "%";
            spec = spec.and((root, criteriaQuery, criteriaBuilder) -> 
                criteriaBuilder.or(
                    criteriaBuilder.like(criteriaBuilder.lower(root.get("firstName")), query),
                    criteriaBuilder.like(criteriaBuilder.lower(root.get("lastName")), query),
                    criteriaBuilder.like(criteriaBuilder.lower(root.get("email")), query),
                    criteriaBuilder.like(root.get("phone"), query)
                )
            );
        }

        if (request.getEmail() != null && !request.getEmail().trim().isEmpty()) {
            spec = spec.and((root, criteriaQuery, criteriaBuilder) ->
                criteriaBuilder.like(criteriaBuilder.lower(root.get("email")), 
                    "%" + request.getEmail().toLowerCase() + "%"));
        }

        if (request.getPhone() != null && !request.getPhone().trim().isEmpty()) {
            spec = spec.and((root, criteriaQuery, criteriaBuilder) ->
                criteriaBuilder.like(root.get("phone"), "%" + request.getPhone() + "%"));
        }

        if (request.getCity() != null && !request.getCity().trim().isEmpty()) {
            spec = spec.and((root, criteriaQuery, criteriaBuilder) ->
                criteriaBuilder.like(criteriaBuilder.lower(root.get("city")), 
                    "%" + request.getCity().toLowerCase() + "%"));
        }

        if (request.getState() != null && !request.getState().trim().isEmpty()) {
            spec = spec.and((root, criteriaQuery, criteriaBuilder) ->
                criteriaBuilder.like(criteriaBuilder.lower(root.get("state")), 
                    "%" + request.getState().toLowerCase() + "%"));
        }

        if (request.getCountry() != null && !request.getCountry().trim().isEmpty()) {
            spec = spec.and((root, criteriaQuery, criteriaBuilder) ->
                criteriaBuilder.like(criteriaBuilder.lower(root.get("country")), 
                    "%" + request.getCountry().toLowerCase() + "%"));
        }

        if (request.getActive() != null) {
            spec = spec.and((root, criteriaQuery, criteriaBuilder) ->
                criteriaBuilder.equal(root.get("active"), request.getActive()));
        }

        if (request.getGender() != null) {
            spec = spec.and((root, criteriaQuery, criteriaBuilder) ->
                criteriaBuilder.equal(root.get("gender"), request.getGender()));
        }

        if (request.getCreatedAfter() != null) {
            spec = spec.and((root, criteriaQuery, criteriaBuilder) ->
                criteriaBuilder.greaterThanOrEqualTo(root.get("createdDate"), request.getCreatedAfter()));
        }

        if (request.getCreatedBefore() != null) {
            spec = spec.and((root, criteriaQuery, criteriaBuilder) ->
                criteriaBuilder.lessThanOrEqualTo(root.get("createdDate"), request.getCreatedBefore()));
        }

        return spec;
    }

    private CustomerResponse convertToResponse(Customer customer) {
        return CustomerResponse.builder()
            .id(customer.getId())
            .firstName(customer.getFirstName())
            .lastName(customer.getLastName())
            .email(customer.getEmail())
            .phone(customer.getPhone())
            .address(customer.getAddress())
            .city(customer.getCity())
            .state(customer.getState())
            .zipCode(customer.getZipCode())
            .country(customer.getCountry())
            .dateOfBirth(customer.getDateOfBirth())
            .gender(customer.getGender())
            .notes(customer.getNotes())
            .active(customer.getActive())
            .createdDate(customer.getCreatedDate())
            .updatedDate(customer.getUpdatedDate())
            .build();
    }
}