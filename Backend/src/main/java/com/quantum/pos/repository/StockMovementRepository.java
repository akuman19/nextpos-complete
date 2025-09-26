package com.quantum.pos.repository;

import com.quantum.pos.entity.Product;
import com.quantum.pos.entity.StockMovement;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface StockMovementRepository extends JpaRepository<StockMovement, Long> {

    /**
     * Busca movimientos de stock por producto
     */
    List<StockMovement> findByProductOrderByCreatedAtDesc(Product product);

    /**
     * Busca movimientos de stock por producto con paginación
     */
    Page<StockMovement> findByProductOrderByCreatedAtDesc(Product product, Pageable pageable);

    /**
     * Busca movimientos de stock por tipo
     */
    List<StockMovement> findByMovementTypeOrderByCreatedAtDesc(StockMovement.MovementType movementType);

    /**
     * Busca movimientos de stock por producto y tipo
     */
    List<StockMovement> findByProductAndMovementTypeOrderByCreatedAtDesc(
            Product product, 
            StockMovement.MovementType movementType);

    /**
     * Busca movimientos de stock por rango de fechas
     */
    @Query("SELECT sm FROM StockMovement sm WHERE sm.createdAt BETWEEN :startDate AND :endDate ORDER BY sm.createdAt DESC")
    List<StockMovement> findByDateRangeOrderByCreatedAtDesc(
            @Param("startDate") LocalDateTime startDate, 
            @Param("endDate") LocalDateTime endDate);

    /**
     * Busca movimientos de stock por producto y rango de fechas
     */
    @Query("SELECT sm FROM StockMovement sm WHERE sm.product = :product AND sm.createdAt BETWEEN :startDate AND :endDate ORDER BY sm.createdAt DESC")
    List<StockMovement> findByProductAndDateRangeOrderByCreatedAtDesc(
            @Param("product") Product product,
            @Param("startDate") LocalDateTime startDate, 
            @Param("endDate") LocalDateTime endDate);

    /**
     * Calcula el stock total actual de un producto basado en movimientos
     */
    @Query("SELECT COALESCE(SUM(CASE WHEN sm.movementType = 'IN' THEN sm.quantity ELSE -sm.quantity END), 0) FROM StockMovement sm WHERE sm.product = :product")
    Integer calculateCurrentStockByMovements(@Param("product") Product product);

    /**
     * Busca movimientos recientes (últimas 24 horas)
     */
    @Query("SELECT sm FROM StockMovement sm WHERE sm.createdAt >= :since ORDER BY sm.createdAt DESC")
    List<StockMovement> findRecentMovements(@Param("since") LocalDateTime since);

    /**
     * Busca movimientos por usuario
     */
    @Query("SELECT sm FROM StockMovement sm WHERE sm.createdBy = :userId ORDER BY sm.createdAt DESC")
    List<StockMovement> findByCreatedByOrderByCreatedAtDesc(@Param("userId") String userId);

    /**
     * Estadísticas de movimientos por tipo en un período
     */
    @Query("SELECT sm.movementType, COUNT(sm), SUM(sm.quantity) FROM StockMovement sm WHERE sm.createdAt BETWEEN :startDate AND :endDate GROUP BY sm.movementType")
    List<Object[]> getMovementStatsByTypeAndDateRange(
            @Param("startDate") LocalDateTime startDate, 
            @Param("endDate") LocalDateTime endDate);
}