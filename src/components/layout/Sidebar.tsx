import { sections, type SectionId } from "../../app/sections";

type Props = {
  active: SectionId;
  onSelect: (id: SectionId) => void;
  onHide: () => void;
};

export function Sidebar({ active, onSelect, onHide }: Props) {
  return (
    <aside className="sidebar">
      <div className="sidebar-head">
        <span>Nexonith Editor</span>
        <button type="button" onClick={onHide} title="Hide sidebar (⌘B)">
          Hide
        </button>
      </div>
      <nav aria-label="Library">
        {sections.map((section) => (
          <button
            key={section.id}
            type="button"
            className="nav-item"
            aria-current={section.id === active ? "page" : undefined}
            onClick={() => onSelect(section.id)}
          >
            {section.label}
          </button>
        ))}
      </nav>
    </aside>
  );
}
