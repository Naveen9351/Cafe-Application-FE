import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Compact reusable table pagination bar for Inventory & Vendor Khata tables.
 */
export default function InvPagination({
  totalItems = 0,
  currentPage = 1,
  pageSize = 8,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [8, 15, 25]
}) {
  if (!totalItems || totalItems <= 0) return null;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIdx = (safePage - 1) * pageSize + 1;
  const endIdx = Math.min(totalItems, safePage * pageSize);

  return (
    <div className="inv-pagination">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span>
          Showing <strong>{startIdx}–{endIdx}</strong> of <strong>{totalItems}</strong>
        </span>
        {onPageSizeChange && (
          <select
            className="inv-input"
            style={{ width: 'auto', padding: '3px 8px', fontSize: 11.5 }}
            value={pageSize}
            onChange={e => onPageSizeChange(Number(e.target.value))}
            title="Rows per page"
          >
            {pageSizeOptions.map(sz => (
              <option key={sz} value={sz}>{sz} / page</option>
            ))}
          </select>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <button
          type="button"
          className="inv-btn"
          style={{ padding: '4px 9px', fontSize: 12 }}
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
        >
          <ChevronLeft size={13} /> Prev
        </button>
        <span style={{ fontSize: 12, fontWeight: 600, color: '#334155', padding: '0 4px' }}>
          Page {safePage} of {totalPages}
        </span>
        <button
          type="button"
          className="inv-btn"
          style={{ padding: '4px 9px', fontSize: 12 }}
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
        >
          Next <ChevronRight size={13} />
        </button>
      </div>
    </div>
  );
}
