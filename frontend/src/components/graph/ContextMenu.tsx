import { useEffect, useRef, useState, useMemo, type ReactNode } from "react";

export interface ContextMenuItem {
  label: string;
  onClick?: () => void;
  danger?: boolean;
  icon?: ReactNode;
  children?: ContextMenuItem[];
  keywords?: string[];
}

interface ContextMenuProps {
  x: number;
  y: number;
  onClose: () => void;
  items: ContextMenuItem[];
  header?: string;
}

type FlatItem = ContextMenuItem & { parentLabel?: string };

export function ContextMenu({ x, y, onClose, items, header }: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState("");
  const [activeSubmenu, setActiveSubmenu] = useState<number | null>(null);

  useEffect(() => {
    setTimeout(() => searchRef.current?.focus(), 50);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const timeout = setTimeout(() => {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("contextmenu", handleClickOutside);
      document.addEventListener("keydown", handleEscape);
    }, 0);
    return () => {
      clearTimeout(timeout);
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("contextmenu", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [onClose]);

  // Flatten hierarchy for search — children surface with their parent label as context
  const flatItems = useMemo<FlatItem[]>(() => {
    const result: FlatItem[] = [];
    for (const item of items) {
      if (item.children && item.children.length > 0) {
        for (const child of item.children) {
          result.push({
            ...child,
            parentLabel: item.label,
            keywords: [...(child.keywords ?? []), item.label],
          });
        }
      } else {
        result.push(item);
      }
    }
    return result;
  }, [items]);

  const searchResults = useMemo<FlatItem[] | null>(() => {
    if (!search.trim()) return null;
    const q = search.toLowerCase();
    return flatItems.filter(
      item =>
        item.label.toLowerCase().includes(q) ||
        item.keywords?.some(k => k.toLowerCase().includes(q))
    );
  }, [search, flatItems]);

  const handleSelect = (item: ContextMenuItem) => {
    item.onClick?.();
    onClose();
  };

  return (
    <div
      ref={menuRef}
      className="fixed z-50 min-w-[180px] rounded-lg bg-[#111111] border border-[rgba(255,255,255,0.08)] shadow-xl overflow-visible"
      style={{ left: `${x}px`, top: `${y}px` }}
    >
      {/* Search */}
      <div className="px-2 pt-2 pb-1.5">
        <input
          ref={searchRef}
          type="text"
          value={search}
          onChange={e => {
            setSearch(e.target.value);
            setActiveSubmenu(null);
          }}
          placeholder="Search…"
          className="w-full px-2 py-1 text-[12px] bg-[#1a1a1a] border border-[rgba(255,255,255,0.08)] rounded-md text-[#e0e0e0] placeholder-[#444] focus:outline-none focus:border-[rgba(255,255,255,0.18)]"
          onMouseDown={e => e.stopPropagation()}
        />
      </div>

      {header && searchResults === null && (
        <div className="px-3 pt-0.5 pb-1 text-[10px] font-semibold tracking-widest text-[#444] uppercase select-none">
          {header}
        </div>
      )}

      <div className="pb-1.5">
        {searchResults !== null ? (
          searchResults.length === 0 ? (
            <div className="px-3 py-2 text-[12px] text-[#444] text-center select-none">
              No results
            </div>
          ) : (
            searchResults.map((item, i) => (
              <button
                key={i}
                onClick={() => handleSelect(item)}
                className={`w-full text-left px-3 py-1.5 text-[13px] flex items-center gap-2.5 transition-colors ${
                  item.danger
                    ? "text-red-400 hover:bg-[#1f1f1f] hover:text-red-300"
                    : "text-[#e0e0e0] hover:bg-[#1f1f1f]"
                }`}
              >
                {item.icon && (
                  <span className="text-[#777] shrink-0 [&_svg]:w-[15px] [&_svg]:h-[15px]">
                    {item.icon}
                  </span>
                )}
                <span>{item.label}</span>
                {item.parentLabel && (
                  <span className="ml-auto text-[10px] text-[#444] shrink-0 pl-2">
                    {item.parentLabel}
                  </span>
                )}
              </button>
            ))
          )
        ) : (
          items.map((item, i) => (
            <div
              key={i}
              className="relative"
              onMouseEnter={() => item.children ? setActiveSubmenu(i) : setActiveSubmenu(null)}
              onMouseLeave={() => setActiveSubmenu(null)}
            >
              <button
                onClick={() => { if (!item.children) handleSelect(item); }}
                className={`w-full text-left px-3 py-1.5 text-[13px] flex items-center gap-2.5 transition-colors ${
                  item.danger
                    ? "text-red-400 hover:bg-[#1f1f1f] hover:text-red-300"
                    : "text-[#e0e0e0] hover:bg-[#1f1f1f]"
                }`}
              >
                {item.icon && (
                  <span className="text-[#777] shrink-0 [&_svg]:w-[15px] [&_svg]:h-[15px]">
                    {item.icon}
                  </span>
                )}
                <span className="flex-1">{item.label}</span>
                {item.children && (
                  <span className="text-[#555] text-[11px] ml-2">›</span>
                )}
              </button>

              {item.children && activeSubmenu === i && (
                <div
                  className="absolute left-full top-0 min-w-[140px] rounded-lg bg-[#111111] border border-[rgba(255,255,255,0.08)] shadow-xl py-1.5"
                  style={{ marginLeft: "4px" }}
                  onMouseEnter={() => setActiveSubmenu(i)}
                >
                  {item.children.map((child, ci) => (
                    <button
                      key={ci}
                      onClick={() => handleSelect(child)}
                      className="w-full text-left px-3 py-1.5 text-[13px] flex items-center gap-2.5 text-[#e0e0e0] hover:bg-[#1f1f1f] transition-colors"
                    >
                      {child.icon && (
                        <span className="text-[#777] shrink-0 [&_svg]:w-[15px] [&_svg]:h-[15px]">
                          {child.icon}
                        </span>
                      )}
                      {child.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
