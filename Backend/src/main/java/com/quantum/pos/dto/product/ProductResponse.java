package com.quantum.pos.dto.product;

import com.quantum.pos.entity.Product;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

@Data
@Builder
public class ProductResponse {
    
    private Long id;
    private String name;
    private String description;
    private String shortDescription;
    private String sku;
    private String barcode;
    private String qrCode;
    private String categoryName;
    private Long categoryId;
    private String brand;
    private List<String> tags;
    private BigDecimal price;
    private BigDecimal cost;
    private BigDecimal wholesalePrice;
    private BigDecimal compareAtPrice;
    private BigDecimal profitMargin;
    private Integer stock;
    private Integer minStock;
    private Integer maxStock;
    private Integer reorderPoint;
    private Integer reorderQuantity;
    private Integer reservedStock;
    private Integer availableStock;
    private BigDecimal weight;
    private BigDecimal length;
    private BigDecimal width;
    private BigDecimal height;
    private Boolean trackStock;
    private Boolean allowBackorder;
    private Boolean taxable;
    private Boolean isDigital;
    private Boolean requiresShipping;
    private Boolean hasVariants;
    private String supplierName;
    private Boolean trackBatches;
    private List<String> images;
    private String thumbnail;
    private String metaTitle;
    private String metaDescription;
    private String searchKeywords;
    private String status;
    private Boolean isVisible;
    private Boolean isFeatured;
    private Boolean allowReviews;
    private Long viewCount;
    private Long salesCount;
    private BigDecimal averageRating;
    private Long reviewCount;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    
    public static ProductResponse fromEntity(Product product) {
        return ProductResponse.builder()
                .id(product.getId())
                .name(product.getName())
                .description(product.getDescription())
                .shortDescription(product.getShortDescription())
                .sku(product.getSku())
                .barcode(product.getBarcode())
                .qrCode(product.getQrCode())
                .categoryName(product.getCategory() != null ? product.getCategory().getName() : null)
                .categoryId(product.getCategory() != null ? product.getCategory().getId() : null)
                .brand(product.getBrand())
                .tags(product.getTags() != null && !product.getTags().isEmpty() ? 
                      Arrays.asList(product.getTags().split(",")) : Collections.emptyList())
                .price(product.getPrice())
                .cost(product.getCost())
                .wholesalePrice(product.getWholesalePrice())
                .compareAtPrice(product.getCompareAtPrice())
                .profitMargin(product.getProfitMargin())
                .stock(product.getStock())
                .minStock(product.getMinStock())
                .maxStock(product.getMaxStock())
                .reorderPoint(product.getReorderPoint())
                .reorderQuantity(product.getReorderQuantity())
                .reservedStock(product.getReservedStock())
                .availableStock(product.getAvailableStock())
                .weight(product.getWeight())
                .length(product.getLength())
                .width(product.getWidth())
                .height(product.getHeight())
                .trackStock(product.getTrackStock())
                .allowBackorder(product.getAllowBackorder())
                .taxable(product.getTaxable())
                .isDigital(product.getIsDigital())
                .requiresShipping(product.getRequiresShipping())
                .hasVariants(product.getHasVariants())
                .supplierName(product.getSupplier() != null ? product.getSupplier().getName() : null)
                .trackBatches(product.getTrackBatches())
                .images(product.getImages() != null && !product.getImages().isEmpty() ? 
                        Arrays.asList(product.getImages().split(",")) : Collections.emptyList())
                .thumbnail(product.getThumbnail())
                .metaTitle(product.getMetaTitle())
                .metaDescription(product.getMetaDescription())
                .searchKeywords(product.getSearchKeywords())
                .status(product.getStatus().name())
                .isVisible(product.getIsVisible())
                .isFeatured(product.getIsFeatured())
                .allowReviews(product.getAllowReviews())
                .viewCount(product.getViewCount())
                .salesCount(product.getSalesCount())
                .averageRating(product.getAverageRating())
                .reviewCount(product.getReviewCount())
                .createdAt(product.getCreatedAt())
                .updatedAt(product.getUpdatedAt())
                .build();
    }
}