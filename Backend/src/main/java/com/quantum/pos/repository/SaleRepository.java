package com.quantum.pos.repository;

import com.quantum.pos.entity.Sale;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface SaleRepository extends JpaRepository<Sale, Long> {
    
    Optional<Sale> findByReceiptNumber(String receiptNumber);
    
    @Query("SELECT s FROM Sale s WHERE s.saleDate BETWEEN :startDate AND :endDate")
    List<Sale> findBySaleDateBetween(
        @Param("startDate") LocalDateTime startDate,
        @Param("endDate") LocalDateTime endDate
    );
    
    @Query("SELECT s FROM Sale s WHERE s.employee.id = :employeeId")
    Page<Sale> findByEmployeeId(@Param("employeeId") Long employeeId, Pageable pageable);
    
    @Query("SELECT s FROM Sale s WHERE s.customer.id = :customerId")
    Page<Sale> findByCustomerId(@Param("customerId") Long customerId, Pageable pageable);
    
    @Query("SELECT s FROM Sale s WHERE s.status = :status")
    Page<Sale> findByStatus(@Param("status") Sale.SaleStatus status, Pageable pageable);
    
    @Query("SELECT SUM(s.total) FROM Sale s WHERE s.status = 'COMPLETED' AND s.saleDate BETWEEN :startDate AND :endDate")
    BigDecimal getTotalSalesBetween(
        @Param("startDate") LocalDateTime startDate,
        @Param("endDate") LocalDateTime endDate
    );
    
    @Query("SELECT COUNT(s) FROM Sale s WHERE s.status = 'COMPLETED' AND s.saleDate BETWEEN :startDate AND :endDate")
    Long getTotalSalesCountBetween(
        @Param("startDate") LocalDateTime startDate,
        @Param("endDate") LocalDateTime endDate
    );
    
    @Query("SELECT s FROM Sale s WHERE s.saleDate >= CURRENT_DATE")
    List<Sale> findTodaysSales();
    
    @Query("SELECT s.paymentMethod, COUNT(s), SUM(s.total) " +
           "FROM Sale s " +
           "WHERE s.status = 'COMPLETED' AND s.saleDate BETWEEN :startDate AND :endDate " +
           "GROUP BY s.paymentMethod")
    List<Object[]> getSalesByPaymentMethod(
        @Param("startDate") LocalDateTime startDate,
        @Param("endDate") LocalDateTime endDate
    );
}