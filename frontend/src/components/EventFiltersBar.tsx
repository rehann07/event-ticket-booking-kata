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
    <div className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-3">
      <label htmlFor="event-search" className="text-xs text-slate-300 flex flex-col gap-1">
        <span>Search events</span>
        <input
          id="event-search"
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchQueryChange(e.target.value)}
          placeholder="Name, venue, category, or code"
          className="w-56 rounded border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-500"
        />
      </label>

      <label htmlFor="filter-category" className="text-xs text-slate-300 flex flex-col gap-1">
        <span>Filter Category</span>
        <select
          id="filter-category"
          value={categoryFilter}
          onChange={(e) => onCategoryFilterChange(e.target.value)}
          className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-100"
        >
          <option value="">All Categories</option>
          {availableCategories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </label>

      <label htmlFor="filter-max-price" className="text-xs text-slate-300 flex flex-col gap-1">
        <span>Max Price</span>
        <input
          id="filter-max-price"
          type="number"
          min={0}
          value={maxPriceFilter}
          onChange={(e) => onMaxPriceFilterChange(e.target.value)}
          placeholder="Any"
          className="w-28 rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-100"
        />
      </label>

      <label htmlFor="filter-from-date" className="text-xs text-slate-300 flex flex-col gap-1">
        <span>From Date</span>
        <input
          id="filter-from-date"
          type="date"
          value={fromDateFilter}
          onChange={(e) => onFromDateFilterChange(e.target.value)}
          className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-100"
        />
      </label>

      <label htmlFor="filter-to-date" className="text-xs text-slate-300 flex flex-col gap-1">
        <span>To Date</span>
        <input
          id="filter-to-date"
          type="date"
          value={toDateFilter}
          onChange={(e) => onToDateFilterChange(e.target.value)}
          className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-100"
        />
      </label>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={onClearFilters}
          className="rounded border border-slate-700 bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs text-slate-200 cursor-pointer"
        >
          Clear Filters
        </button>
      )}
    </div>
  );
}
