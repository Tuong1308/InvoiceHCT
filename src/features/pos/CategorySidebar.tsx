import React from 'react';
import { Category } from '../../types/database';

interface CategorySidebarProps {
  categories: Category[];
  selectedCategoryId: string | null;
  onSelectCategory: (id: string | null) => void;
  isSearching: boolean;
}

export const CategorySidebar: React.FC<CategorySidebarProps> = ({
  categories,
  selectedCategoryId,
  onSelectCategory,
  isSearching,
}) => {
  return (
    <>
      {/* Desktop Column (>= 1024px) */}
      <aside className="hidden lg:flex flex-col w-48 bg-surface border-r border-line shrink-0 select-none overflow-y-auto">
        <div className="px-3.5 py-3 border-b border-line">
          <span className="text-xs font-medium text-ink-muted">
            {categories.length > 0 ? 'Danh mục' : ''}
          </span>
        </div>
        <div className="p-2 space-y-1">
          {categories
            .filter((c) => c.active)
            .map((cat) => {
              const isSelected = !isSearching && selectedCategoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => onSelectCategory(cat.id)}
                  className={`w-full min-h-[44px] flex items-center px-3 py-2.5 rounded-[6px] font-medium text-sm transition-colors duration-150 text-left cursor-pointer ${
                    isSelected
                      ? 'bg-brand text-brand-ink'
                      : 'text-ink hover:bg-surface-muted'
                  }`}
                >
                  <span className="truncate">{cat.name}</span>
                </button>
              );
            })}
        </div>
      </aside>

      {/* Mobile & Tablet Horizontal Scroll Row (< 1024px) */}
      <div className="lg:hidden flex items-center gap-2 px-3 py-2 bg-surface border-b border-line overflow-x-auto no-scrollbar shrink-0 select-none">
        {categories
          .filter((c) => c.active)
          .map((cat) => {
            const isSelected = !isSearching && selectedCategoryId === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => onSelectCategory(cat.id)}
                className={`whitespace-nowrap min-h-[44px] px-3.5 py-2 rounded-[6px] text-sm font-medium transition-colors duration-150 shrink-0 cursor-pointer ${
                  isSelected
                    ? 'bg-brand text-brand-ink'
                    : 'bg-surface-muted text-ink hover:bg-line'
                }`}
              >
                {cat.name}
              </button>
            );
          })}
      </div>
    </>
  );
};

