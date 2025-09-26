package com.quantum.pos.service;

import com.quantum.pos.dto.product.*;
import com.quantum.pos.entity.Category;
import com.quantum.pos.entity.Product;
import com.quantum.pos.entity.ProductVariant;
import com.quantum.pos.entity.StockMovement;
import com.quantum.pos.exception.BadRequestException;
import com.quantum.pos.exception.ResourceNotFoundException;
import com.quantum.pos.repository.CategoryRepository;
import com.quantum.pos.repository.ProductRepository;
import com.quantum.pos.repository.StockMovementRepository;
import com.quantum.pos.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class ProductService {
    
    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final StockMovementRepository stockMovementRepository;
    
    @Transactional(readOnly = true)
    public Page<ProductResponse> getAllProducts(Pageable pageable) {
        Page<Product> products = productRepository.findActiveProducts(pageable);
        return products.map(ProductResponse::fromEntity);
    }
    
    @Transactional(readOnly = true)
    public ProductResponse getProductById(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado con ID: " + id));
        return ProductResponse.fromEntity(product);
    }
    
    @Transactional(readOnly = true)
    public ProductResponse getProductBySku(String sku) {
        Product product = productRepository.findBySku(sku)
                .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado con SKU: " + sku));
        return ProductResponse.fromEntity(product);
    }
    
    @Transactional(readOnly = true)
    public ProductResponse getProductByBarcode(String barcode) {
        Product product = productRepository.findByBarcode(barcode)
                .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado con código de barras: " + barcode));
        return ProductResponse.fromEntity(product);
    }
    
    @Transactional
    public ProductResponse createProduct(CreateProductRequest request) {
        // Validations
        if (productRepository.existsBySku(request.getSku())) {
            throw new BadRequestException("Ya existe un producto con el SKU: " + request.getSku());
        }
        
        if (request.getBarcode() != null && productRepository.existsByBarcode(request.getBarcode())) {
            throw new BadRequestException("Ya existe un producto con el código de barras: " + request.getBarcode());
        }
        
        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Categoría no encontrada"));
        
        Product product = new Product();
        product.setName(request.getName());
        product.setDescription(request.getDescription());
        product.setShortDescription(request.getShortDescription());
        product.setSku(request.getSku());
        product.setBarcode(request.getBarcode());
        product.setCategory(category);
        product.setBrand(request.getBrand());
        product.setTags(String.join(",", request.getTags()));
        product.setPrice(request.getPrice());
        product.setCost(request.getCost());
        product.setWholesalePrice(request.getWholesalePrice());
        product.setCompareAtPrice(request.getCompareAtPrice());
        product.setStock(request.getStock());
        product.setMinStock(request.getMinStock());
        product.setMaxStock(request.getMaxStock());
        product.setReorderPoint(request.getReorderPoint());
        product.setReorderQuantity(request.getReorderQuantity());
        product.setWeight(request.getWeight());
        product.setLength(request.getLength());
        product.setWidth(request.getWidth());
        product.setHeight(request.getHeight());
        product.setTrackStock(request.getTrackStock());
        product.setAllowBackorder(request.getAllowBackorder());
        product.setTaxable(request.getTaxable());
        product.setIsDigital(request.getIsDigital());
        product.setRequiresShipping(request.getRequiresShipping());
        product.setImages(request.getImages() != null ? String.join(",", request.getImages()) : null);
        product.setThumbnail(request.getThumbnail());
        product.setStatus(Product.ProductStatus.ACTIVE);
        product.setIsVisible(true);
        product.setIsActive(true);
        
        // Calculate profit margin
        if (product.getCost().compareTo(BigDecimal.ZERO) > 0) {
            BigDecimal margin = product.getPrice().subtract(product.getCost())
                    .divide(product.getCost(), 4, RoundingMode.HALF_UP)
                    .multiply(BigDecimal.valueOf(100));
            product.setProfitMargin(margin);
        }
        
        Product savedProduct = productRepository.save(product);
        
        // Create initial stock movement if stock > 0
        if (savedProduct.getStock() > 0) {
            createStockMovement(savedProduct, null, StockMovement.MovementType.IN, 
                    savedProduct.getStock(), "Stock inicial");
        }
        
        log.info("Producto creado: {} con ID: {}", savedProduct.getName(), savedProduct.getId());
        return ProductResponse.fromEntity(savedProduct);
    }
    
    @Transactional
    public ProductResponse updateProduct(Long id, UpdateProductRequest request) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado"));
        
        // Check SKU uniqueness if changed
        if (!product.getSku().equals(request.getSku()) && productRepository.existsBySku(request.getSku())) {
            throw new BadRequestException("Ya existe un producto con el SKU: " + request.getSku());
        }
        
        // Check barcode uniqueness if changed
        if (request.getBarcode() != null && !request.getBarcode().equals(product.getBarcode()) 
                && productRepository.existsByBarcode(request.getBarcode())) {
            throw new BadRequestException("Ya existe un producto con el código de barras: " + request.getBarcode());
        }
        
        if (request.getCategoryId() != null && !request.getCategoryId().equals(product.getCategory().getId())) {
            Category category = categoryRepository.findById(request.getCategoryId())
                    .orElseThrow(() -> new ResourceNotFoundException("Categoría no encontrada"));
            product.setCategory(category);
        }
        
        // Update fields
        product.setName(request.getName());
        product.setDescription(request.getDescription());
        product.setShortDescription(request.getShortDescription());
        product.setSku(request.getSku());
        product.setBarcode(request.getBarcode());
        product.setBrand(request.getBrand());
        product.setTags(request.getTags() != null ? String.join(",", request.getTags()) : null);
        product.setPrice(request.getPrice());
        product.setCost(request.getCost());
        product.setWholesalePrice(request.getWholesalePrice());
        product.setCompareAtPrice(request.getCompareAtPrice());
        product.setMinStock(request.getMinStock());
        product.setMaxStock(request.getMaxStock());
        product.setReorderPoint(request.getReorderPoint());
        product.setReorderQuantity(request.getReorderQuantity());
        product.setWeight(request.getWeight());
        product.setLength(request.getLength());
        product.setWidth(request.getWidth());
        product.setHeight(request.getHeight());
        product.setTrackStock(request.getTrackStock());
        product.setAllowBackorder(request.getAllowBackorder());
        product.setTaxable(request.getTaxable());
        product.setIsDigital(request.getIsDigital());
        product.setRequiresShipping(request.getRequiresShipping());
        product.setImages(request.getImages() != null ? String.join(",", request.getImages()) : null);
        product.setThumbnail(request.getThumbnail());
        
        // Recalculate profit margin
        if (product.getCost().compareTo(BigDecimal.ZERO) > 0) {
            BigDecimal margin = product.getPrice().subtract(product.getCost())
                    .divide(product.getCost(), 4, RoundingMode.HALF_UP)
                    .multiply(BigDecimal.valueOf(100));
            product.setProfitMargin(margin);
        }
        
        Product updatedProduct = productRepository.save(product);
        log.info("Producto actualizado: {} con ID: {}", updatedProduct.getName(), updatedProduct.getId());
        return ProductResponse.fromEntity(updatedProduct);
    }
    
    @Transactional
    public void deleteProduct(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado"));
        
        product.setIsActive(false);
        productRepository.save(product);
        
        log.info("Producto eliminado (soft delete): {} con ID: {}", product.getName(), product.getId());
    }
    
    @Transactional
    public ProductResponse updateStock(Long id, UpdateStockRequest request) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado"));
        
        if (!product.getTrackStock()) {
            throw new BadRequestException("Este producto no tiene seguimiento de stock habilitado");
        }
        
        int oldStock = product.getStock();
        int newStock = request.getNewStock();
        int difference = newStock - oldStock;
        
        product.setStock(newStock);
        Product updatedProduct = productRepository.save(product);
        
        // Create stock movement
        StockMovement.MovementType movementType = difference > 0 ? 
                StockMovement.MovementType.IN : StockMovement.MovementType.OUT;
        
        createStockMovement(updatedProduct, null, movementType, Math.abs(difference), request.getReason());
        
        log.info("Stock actualizado para producto {}: {} -> {}", product.getName(), oldStock, newStock);
        return ProductResponse.fromEntity(updatedProduct);
    }
    
    @Transactional
    public ProductResponse adjustStock(Long id, AdjustStockRequest request) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado"));
        
        if (!product.getTrackStock()) {
            throw new BadRequestException("Este producto no tiene seguimiento de stock habilitado");
        }
        
        int oldStock = product.getStock();
        int newStock = oldStock + request.getQuantity();
        
        if (newStock < 0) {
            throw new BadRequestException("El stock no puede ser negativo");
        }
        
        product.setStock(newStock);
        Product updatedProduct = productRepository.save(product);
        
        // Create stock movement
        StockMovement.MovementType movementType = request.getQuantity() > 0 ? 
                StockMovement.MovementType.IN : StockMovement.MovementType.OUT;
        
        createStockMovement(updatedProduct, null, movementType, Math.abs(request.getQuantity()), request.getReason());
        
        log.info("Stock ajustado para producto {}: {} -> {} ({}{})", 
                product.getName(), oldStock, newStock, 
                request.getQuantity() > 0 ? "+" : "", request.getQuantity());
        
        return ProductResponse.fromEntity(updatedProduct);
    }
    
    @Transactional(readOnly = true)
    public Page<ProductResponse> searchProducts(ProductSearchRequest request, Pageable pageable) {
        Page<Product> products = productRepository.searchProducts(
                request.getSearch(),
                request.getCategoryId(),
                request.getMinPrice(),
                request.getMaxPrice(),
                request.getInStock(),
                pageable
        );
        return products.map(ProductResponse::fromEntity);
    }
    
    @Transactional(readOnly = true)
    public List<ProductResponse> getLowStockProducts() {
        List<Product> products = productRepository.findLowStockProducts();
        return products.stream()
                .map(ProductResponse::fromEntity)
                .collect(Collectors.toList());
    }
    
    @Transactional(readOnly = true)
    public List<ProductResponse> getOutOfStockProducts() {
        List<Product> products = productRepository.findOutOfStockProducts();
        return products.stream()
                .map(ProductResponse::fromEntity)
                .collect(Collectors.toList());
    }
    
    @Transactional(readOnly = true)
    public List<ProductResponse> getTopSellingProducts(int limit) {
        List<Product> products = productRepository.findTopSellingProducts(
                org.springframework.data.domain.PageRequest.of(0, limit));
        return products.stream()
                .map(ProductResponse::fromEntity)
                .collect(Collectors.toList());
    }
    
    private void createStockMovement(Product product, ProductVariant variant, 
                                   StockMovement.MovementType type, int quantity, String reason) {
        StockMovement movement = new StockMovement();
        movement.setProduct(product);
        movement.setVariant(variant);
        movement.setType(type);
        movement.setQuantity(quantity);
        movement.setReason(reason);
        movement.setUser(getCurrentUser());
        movement.setIsActive(true);
        
        stockMovementRepository.save(movement);
    }
    
    private com.quantum.pos.entity.User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof UserPrincipal) {
            UserPrincipal userPrincipal = (UserPrincipal) authentication.getPrincipal();
            // Here you would typically fetch the User entity from the database
            // For now, we'll return null and handle it in the calling method
            return null;
        }
        return null;
    }
}