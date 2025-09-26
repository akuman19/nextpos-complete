package com.quantum.pos.repository;

import com.quantum.pos.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CategoryRepository extends JpaRepository<Category, Long> {

    /**
     * Busca categorías por nombre (case-insensitive)
     */
    List<Category> findByNameContainingIgnoreCase(String name);

    /**
     * Busca una categoría por nombre exacto
     */
    Optional<Category> findByNameIgnoreCase(String name);

    /**
     * Busca categorías activas
     */
    List<Category> findByIsActiveTrue();

    /**
     * Busca categorías por descripción
     */
    List<Category> findByDescriptionContainingIgnoreCase(String description);

    /**
     * Cuenta productos por categoría
     */
    @Query("SELECT COUNT(p) FROM Product p WHERE p.category.id = :categoryId AND p.isActive = true")
    long countActiveProductsByCategoryId(@Param("categoryId") Long categoryId);

    /**
     * Busca categorías con productos activos
     */
    @Query("SELECT DISTINCT c FROM Category c JOIN c.products p WHERE p.isActive = true AND c.isActive = true")
    List<Category> findCategoriesWithActiveProducts();

    /**
     * Verifica si existe una categoría con el nombre dado (excluyendo una categoría específica)
     */
    @Query("SELECT COUNT(c) > 0 FROM Category c WHERE LOWER(c.name) = LOWER(:name) AND c.id <> :excludeId")
    boolean existsByNameIgnoreCaseAndIdNot(@Param("name") String name, @Param("excludeId") Long excludeId);

    /**
     * Verifica si existe una categoría con el nombre dado
     */
    boolean existsByNameIgnoreCase(String name);
}