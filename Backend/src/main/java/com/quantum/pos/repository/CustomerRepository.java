package com.quantum.pos.repository;

import com.quantum.pos.entity.Customer;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CustomerRepository extends JpaRepository<Customer, Long>, JpaSpecificationExecutor<Customer> {
    
    Optional<Customer> findByEmail(String email);
    
    Optional<Customer> findByTaxId(String taxId);
    
    Optional<Customer> findByPhone(String phone);
    
    Boolean existsByEmail(String email);
    
    Boolean existsByTaxId(String taxId);
    
    Boolean existsByPhone(String phone);
    
    @Query("SELECT c FROM Customer c WHERE c.isActive = true")
    Page<Customer> findActiveCustomers(Pageable pageable);
    
    @Query("SELECT c FROM Customer c WHERE " +
           "(:search IS NULL OR LOWER(c.name) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(c.email) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(c.phone) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(c.taxId) LIKE LOWER(CONCAT('%', :search, '%'))) AND " +
           "c.isActive = true")
    Page<Customer> searchCustomers(@Param("search") String search, Pageable pageable);
    
    @Query("SELECT c FROM Customer c WHERE c.customerType = :type AND c.isActive = true")
    Page<Customer> findByCustomerType(@Param("type") String type, Pageable pageable);
    
    @Query("SELECT c FROM Customer c ORDER BY c.totalPurchases DESC")
    List<Customer> findTopCustomersByTotalSpent(Pageable pageable);
    
    @Query("SELECT c FROM Customer c ORDER BY c.createdDate DESC")
    List<Customer> findRecentCustomers(Pageable pageable);
    
    @Query("SELECT c.id as customerId, c.name as customerName, c.totalPurchases as totalSpent, " +
           "c.purchaseCount as totalOrders, c.lastPurchaseDate as lastPurchase FROM Customer c WHERE c.id = :customerId")
    Object getCustomerStats(@Param("customerId") Long customerId);
}