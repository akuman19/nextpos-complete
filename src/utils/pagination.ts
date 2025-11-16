/**
 * Utilidades de Paginación
 * Ayuda a implementar paginación eficiente en listas grandes
 */

export interface PaginationOptions {
  page: number;
  pageSize: number;
  total?: number;
}

export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
  };
}

export class PaginationHelper {
  /**
   * Paginar array
   */
  static paginate<T>(
    items: T[],
    options: PaginationOptions
  ): PaginatedResult<T> {
    const { page, pageSize } = options;
    const total = options.total ?? items.length;
    const totalPages = Math.ceil(total / pageSize);
    const startIndex = (page - 1) * pageSize;
    const endIndex = startIndex + pageSize;

    const paginatedItems = items.slice(startIndex, endIndex);

    return {
      data: paginatedItems,
      pagination: {
        page,
        pageSize,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrevious: page > 1
      }
    };
  }

  /**
   * Calcular offset para queries
   */
  static getOffset(page: number, pageSize: number): number {
    return (page - 1) * pageSize;
  }

  /**
   * Validar opciones de paginación
   */
  static validate(options: PaginationOptions): PaginationOptions {
    const page = Math.max(1, Math.floor(options.page) || 1);
    const pageSize = Math.max(1, Math.min(100, Math.floor(options.pageSize) || 20));

    return {
      page,
      pageSize,
      total: options.total
    };
  }
}

export default PaginationHelper;

