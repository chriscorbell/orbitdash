import { ArrowDown, ArrowUp, Ellipsis, Pencil, Trash2 } from "lucide-react";
import {
  IconButton,
  Menu,
  MenuTrigger,
  MenuContent,
  MenuItem,
  Separator,
} from "@chriscorbell/motif";

interface CategoryMenuProps {
  name: string;
  first: boolean;
  last: boolean;
  onRename: () => void;
  onMove: (offset: number) => void;
  onDelete: () => void;
}

export function CategoryMenu({ name, first, last, onRename, onMove, onDelete }: CategoryMenuProps) {
  return (
    <Menu>
      <MenuTrigger asChild>
        <IconButton className="button" label={`Actions for ${name}`}>
          <Ellipsis aria-hidden="true" />
        </IconButton>
      </MenuTrigger>
      <MenuContent aria-label={`Actions for ${name}`}>
        <MenuItem onSelect={onRename}>
          <Pencil />
          Rename
        </MenuItem>
        <MenuItem disabled={first} onSelect={() => onMove(-1)}>
          <ArrowUp />
          Move earlier
        </MenuItem>
        <MenuItem disabled={last} onSelect={() => onMove(1)}>
          <ArrowDown />
          Move later
        </MenuItem>
        <Separator />
        <MenuItem data-danger="true" onSelect={onDelete}>
          <Trash2 />
          Delete
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}
