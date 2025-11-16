/**
 * Hook reutilizable para paginación
 */

import { useState, useMemo, useCallback } from 'react';
import { PaginationHelper, PaginationOptions, PaginatedResult } from '../utils/pagination';

export interface UsePaginationOptions<T> {
  items: T[];
  initialPage?: number;
  initialPageSize?: number;
  autoReset?: boolean; // Resetear a página 1 cuando cambian los items
}

export interface UsePaginationReturn<T> {
  // Datos paginados
  paginatedItems: T[];
  // Metadata de paginación
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
  };
  // Funciones de control
  goToPage: (page: number) => void;
  nextPage: () => void;
  previousPage: () => void;
  setPageSize: (size: number) => void;
  reset: () => void;
}

export function usePagination<T>({
  items,
  initialPage = 1,
  initialPageSize = 20,
  autoReset = true
}: UsePaginationOptions<T>): UsePaginationReturn<T> {
  const [page, setPage] = useState(initialPage);
  const [pageSize, setPageSizeState] = useState(initialPageSize);

  // Resetear página cuando cambian los items (si autoReset está activado)
  const prevItemsLength = useMemo(() => items.length, []);
  if (autoReset && items.length !== prevItemsLength && page > 1) {
    // Esto se ejecutará en el siguiente render
    setTimeout(() => setPage(1), 0);
  }

  // Calcular paginación
  const paginationResult = useMemo(() => {
    const options: PaginationOptions = PaginationHelper.validate({
      page,
      pageSize,
      total: items.length
    });

    return PaginationHelper.paginate(items, options);
  }, [items, page, pageSize]);

  // Funciones de control
  const goToPage = useCallback((newPage: number) => {
    const totalPages = Math.ceil(items.length / pageSize);
    const validPage = Math.max(1, Math.min(newPage, totalPages));
    setPage(validPage);
  }, [items.length, pageSize]);

  const nextPage = useCallback(() => {
    if (paginationResult.pagination.hasNext) {
      setPage(prev => prev + 1);
    }
  }, [paginationResult.pagination.hasNext]);

  const previousPage = useCallback(() => {
    if (paginationResult.pagination.hasPrevious) {
      setPage(prev => prev - 1);
    }
  }, [paginationResult.pagination.hasPrevious]);

  const setPageSize = useCallback((newSize: number) => {
    const validated = PaginationHelper.validate({
      page: 1,
      pageSize: newSize
    });
    setPageSizeState(validated.pageSize);
    setPage(1); // Resetear a primera página al cambiar tamaño
  }, []);

  const reset = useCallback(() => {
    setPage(initialPage);
    setPageSizeState(initialPageSize);
  }, [initialPage, initialPageSize]);

  return {
    paginatedItems: paginationResult.data,
    pagination: paginationResult.pagination,
    goToPage,
    nextPage,
    previousPage,
    setPageSize,
    reset
  };
}

export default usePagination;

