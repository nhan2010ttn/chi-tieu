import type { Category } from '../types';

interface Props {
  categories: Category[];
  selectedId?: number;
  onSelect: (id: number) => void;
}

export default function CategoryPicker({ categories, selectedId, onSelect }: Props) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {categories.map(cat => (
        <button
          key={cat.id}
          onClick={() => onSelect(cat.id!)}
          className={`p-2 rounded-xl flex flex-col items-center gap-1 transition border-2 ${
            selectedId === cat.id
              ? 'border-sky-500 bg-sky-50 dark:bg-sky-900/30'
              : 'border-transparent bg-gray-50 dark:bg-gray-700/50'
          }`}
        >
          <span className="text-2xl">{cat.icon}</span>
          <span className="text-xs text-gray-700 dark:text-gray-300 truncate w-full text-center">
            {cat.name}
          </span>
        </button>
      ))}
    </div>
  );
}