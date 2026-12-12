interface EventFiltersBarProps {
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  categoryFilter: string;
  onCategoryFilterChange: (value: string) => void;
  availableCategories: string[];
  maxPriceFilter: string;
  onMaxPriceFilterChange: (value: string) => void;
  fromDateFilter: string;
  onFromDateFilterChange: (value: string) => void;
  toDateFilter: string;
  onToDateFilterChange: (value: string) => void;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
}

const controlClass =
  "w-full rounded-lg border border-slate-700/80 bg-slate-950/90 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 focus:outline-none transition";

export default function EventFiltersBar({
  searchQuery,
  onSearchQueryChange,
  categoryFilter,
  onCategoryFilterChange,
  availableCategories,
  maxPriceFilter,
  onMaxPriceFilterChange,
  fromDateFilter,
  onFromDateFilterChange,
  toDateFilter,
  onToDateFilterChange,
  hasActiveFilters,
  onClearFilters,
}: EventFiltersBarProps) {
  return (
    <div className="rounded-2xl border border-slate-800/90 bg-slate-900/75 p-4 shadow-lg shadow-black/20 backdrop-blur-sm space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
        <label htmlFor="event-search" className="text-xs font-medium text-slate-300 flex flex-col gap-1.5 lg:col-span-2">
          <span>Search events</span>
          <input
            id="event-search"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            placeholder="Name, venue, category, or code"
            className={controlClass}
          />
        </label>

        <label htmlFor="filter-category" className="text-xs font-medium text-slate-300 flex flex-col gap-1.5">
          <span>Filter Category</span>
          <select
            id="filter-category"
            value={categoryFilter}
            onChange={(e) => onCategoryFilterChange(e.target.value)}
            className={controlClass}
          >
            <option value="">All Categories</option>
            {availableCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </label>

        <label htmlFor="filter-max-price" className="text-xs font-medium text-slate-300 flex flex-col gap-1.5">
          <span>Max Price</span>
          <input
            id="filter-max-price"
            type="number"
            min={0}
            value={maxPriceFilter}
            onChange={(e) => onMaxPriceFilterChange(e.target.value)}
            placeholder="Any ₹"
            className={controlClass}
          />
        </label>

        <label htmlFor="filter-from-date" className="text-xs font-medium text-slate-300 flex flex-col gap-1.5">
          <span>From Date</span>
          <input
            id="filter-from-date"
            type="date"
            value={fromDateFilter}
            onChange={(e) => onFromDateFilterChange(e.target.value)}
            className={controlClass}
          />
        </label>

        <label htmlFor="filter-to-date" className="text-xs font-medium text-slate-300 flex flex-col gap-1.5">
          <span>To Date</span>
          <input
            id="filter-to-date"
            type="date"
            value={toDateFilter}
            onChange={(e) => onToDateFilterChange(e.target.value)}
            className={controlClass}
          />
        </label>
      </div>

      {hasActiveFilters && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClearFilters}
            className="rounded-lg border border-slate-700 bg-slate-800/90 hover:bg-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 cursor-pointer transition"
          >
            Clear Filters
          </button>
        </div>
      )}
    </div>
  );
}
