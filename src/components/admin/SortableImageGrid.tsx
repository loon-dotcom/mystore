import {
  DndContext,
  closestCenter,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  horizontalListSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface Props {
  urls: string[];
  onChange: (urls: string[]) => void;
}

function SortableImage({ url, index, onRemove }: { url: string; index: number; onRemove: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: url });

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition: transition ?? 'transform 200ms cubic-bezier(0.25, 1, 0.5, 1)',
        zIndex: isDragging ? 10 : undefined,
      }}
      className={[
        'relative shrink-0 w-24 h-24 rounded-xl overflow-hidden bg-vault-card border border-vault-border select-none',
        isDragging ? 'opacity-60 scale-[1.04] shadow-xl' : 'hover:scale-[1.02] transition-transform duration-150',
      ].join(' ')}
    >
      {/* drag handle area (whole card minus delete button) */}
      <div
        className="absolute inset-0 cursor-grab active:cursor-grabbing"
        {...attributes}
        {...listeners}
      />
      <img src={url} alt="" className="w-full h-full object-cover pointer-events-none" />

      {index === 0 && (
        <div className="absolute bottom-1 left-1 bg-black/75 text-[8px] font-bold text-[#F5F5F1] tracking-[0.12em] px-1.5 py-0.5 rounded">
          MAIN
        </div>
      )}

      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => { e.stopPropagation(); onRemove(); }}
        className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/75 flex items-center justify-center text-neutral-300 text-xs hover:bg-red-500/90 hover:text-white transition-colors z-10"
      >
        ×
      </button>
    </div>
  );
}

export default function SortableImageGrid({ urls, onChange }: Props) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor,   { activationConstraint: { delay: 200, tolerance: 6 } }),
  );

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const oldIdx = urls.indexOf(active.id as string);
    const newIdx = urls.indexOf(over.id as string);
    onChange(arrayMove(urls, oldIdx, newIdx));
  }

  if (urls.length === 0) return null;

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={urls} strategy={horizontalListSortingStrategy}>
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          {urls.map((url, i) => (
            <SortableImage
              key={url}
              url={url}
              index={i}
              onRemove={() => onChange(urls.filter((u) => u !== url))}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
