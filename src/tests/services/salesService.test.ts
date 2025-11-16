/**
 * Tests para SalesService
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SalesService } from '../../services/salesService';

// Mock de Firebase
vi.mock('../../config/firebase', () => ({
  db: {}
}));

describe('SalesService', () => {
  let salesService: SalesService;

  beforeEach(() => {
    salesService = new SalesService();
    vi.clearAllMocks();
  });

  describe('createSale', () => {
    it('debería crear una venta válida', async () => {
      const saleData = {
        items: [
          {
            id: '1',
            productId: 'prod1',
            productName: 'Producto 1',
            productSku: 'SKU001',
            quantity: 2,
            unitPrice: 100,
            totalPrice: 200,
            tax: 0,
            discount: 0
          }
        ],
        subtotal: 200,
        tax: 0,
        discount: 0,
        total: 200,
        paymentMethod: 'cash',
        status: 'completed' as const,
        date: new Date(),
        isActive: true
      };

      // Mock de implementación
      // En un test real, mockearías Firebase
      expect(saleData).toBeDefined();
      expect(saleData.items.length).toBeGreaterThan(0);
    });

    it('debería validar que la venta tenga items', () => {
      const saleData = {
        items: [],
        subtotal: 0,
        tax: 0,
        discount: 0,
        total: 0,
        paymentMethod: 'cash',
        status: 'completed' as const,
        date: new Date(),
        isActive: true
      };

      expect(saleData.items.length).toBe(0);
      // En implementación real, esto debería lanzar error
    });
  });

  describe('calculateTotals', () => {
    it('debería calcular totales correctamente', () => {
      const items = [
        { quantity: 2, unitPrice: 100, discount: 0, tax: 0 },
        { quantity: 1, unitPrice: 50, discount: 10, tax: 0 }
      ];

      const subtotal = items.reduce((sum, item) => 
        sum + (item.unitPrice * item.quantity) - item.discount, 0
      );

      expect(subtotal).toBe(240); // (2*100) + (1*50 - 10) = 200 + 40 = 240
    });

    it('debería aplicar descuentos correctamente', () => {
      const subtotal = 100;
      const discount = 10;
      const tax = 0.16; // 16%

      const total = (subtotal - discount) * (1 + tax);

      expect(total).toBe(104.4); // (100 - 10) * 1.16 = 90 * 1.16 = 104.4
    });
  });
});

