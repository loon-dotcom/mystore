import { classNames } from '../../utils/formatters';

export interface CategoryItem {
  key: string;
  label: string;
  icon?: React.ReactNode;
  count?: number;
}

interface CategoryRailProps {
  items: CategoryItem[];
  active: string | null;
  onSelect: (key: string | null) => void;
  className?: string;
}

export default function CategoryRail({ items, active, onSelect, className }: CategoryRailProps) {
  return (
    <div className={classNames('overflow-x-auto scrollbar-none -mx-4 px-4', className)}>
      <div className="flex gap-2 w-max pb-1">
        {items.map((item) => {
          const isActive = active === item.key;
          return (
            <button
              key={item.key}
              onClick={() => onSelect(isActive ? null : item.key)}
              className={classNames(
                'shrink-0 flex items-center gap-1.5 px-3.5 h-9 rounded-full text-[12px] font-semibold border transition-all duration-200 active:scale-[0.97]',
                isActive
                  ? 'bg-[#C5A059]/12 text-[#C5A059] border-[#C5A059]/40'
                  : 'bg-[#111111] text-neutral-400 border-[#1A1A1A] hover:border-neutral-700 hover:text-neutral-200',
              )}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.count != null && (
                <span className={classNames('text-[10px] tabular-nums', isActive ? 'text-[#C5A059]/70' : 'text-neutral-600')}>
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
