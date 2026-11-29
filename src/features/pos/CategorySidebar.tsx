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
      <aside className="hidden lg:flex flex-col w-48 bg-white border-r border-zinc-200 shrink-0 select-none overflow-y-auto">
        <div className="px-3.5 py-2.5 border-b border-zinc-100">
          <span className="text-xs font-medium text-zinc-500">
            Danh mục
          </span>
        </div>
        <div className="p-2 space-y-0.5">
          {categories
            .filter((c) => c.active)
            .map((cat) => {
              const isSelected = !isSearching && selectedCategoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => onSelectCategory(cat.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg font-medium text-sm transition-colors text-left cursor-pointer ${
                    isSelected
                      ? 'bg-zinc-900 text-white'
                      : 'text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900'
                  }`}
                >
                  <span className="truncate">{cat.name}</span>
                </button>
              );
            })}
        </div>
      </aside>

      {/* Mobile & Tablet Horizontal Scroll Row (< 1024px) */}
      <div className="lg:hidden flex items-center gap-1.5 px-3 py-2 bg-white border-b border-zinc-200 overflow-x-auto no-scrollbar shrink-0 select-none">
        {categories
          .filter((c) => c.active)
          .map((cat) => {
            const isSelected = !isSearching && selectedCategoryId === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => onSelectCategory(cat.id)}
                className={`whitespace-nowrap px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors shrink-0 cursor-pointer ${
                  isSelected
                    ? 'bg-zinc-900 text-white'
                    : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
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

