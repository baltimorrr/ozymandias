import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { CheckIcon, ChevronDownIcon, TagIcon, XIcon } from "lucide-react";
import { useState, type FormEvent } from "react";
import { glass } from "./glass";
import { useStudyTypes } from "./hooks/useStudyTypes";
import { MAX_TYPE_NAME_LENGTH, type AddTypeError } from "./lib/studyTypes";

const ADD_ERRORS: Record<AddTypeError, string> = {
  empty: "Name required",
  "too-long": `Max ${MAX_TYPE_NAME_LENGTH} characters`,
  duplicate: "Already exists",
};

/** Dropdown to pick the learning type that studied time is logged under. */
export const StudyTypeSelect = () => {
  const { activeTypes, selectedType, select, add, archive } = useStudyTypes();
  const [open, setOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [error, setError] = useState<AddTypeError | null>(null);

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) {
      setNewName("");
      setError(null);
    }
  };

  const onAdd = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const addError = add(newName);
    setError(addError);
    if (!addError) setNewName("");
  };

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`Learning type: ${selectedType.name}`}
          className={cn(
            glass.pill,
            glass.focusRing,
            "flex h-10 max-w-[55vw] items-center gap-2 px-4 text-sm",
          )}
        >
          <TagIcon className="size-4 shrink-0 text-white/70" />
          <span className="truncate">{selectedType.name}</span>
          <ChevronDownIcon className="size-4 shrink-0 text-white/70" />
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        className={cn(glass.overlayPanel, "w-72 max-w-[calc(100vw-2rem)] p-2")}
      >
        <p className={cn(glass.caption, "px-2 pt-1 pb-2 text-white/60")}>
          Learning type
        </p>
        <ul className="flex max-h-60 flex-col gap-0.5 overflow-y-auto">
          {activeTypes.map((type) => {
            const isSelected = type.id === selectedType.id;
            return (
              <li key={type.id} className="group flex items-center gap-1">
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    select(type.id);
                    setOpen(false);
                  }}
                  className={cn(
                    glass.focusRing,
                    "flex h-9 min-w-0 flex-1 items-center gap-2 rounded-lg px-2 text-left text-sm transition-colors hover:bg-white/10",
                    isSelected ? "text-white" : "text-white/75",
                  )}
                >
                  <CheckIcon
                    className={cn(
                      "size-4 shrink-0",
                      isSelected ? "opacity-100" : "opacity-0",
                    )}
                  />
                  <span className="truncate">{type.name}</span>
                </button>
                <button
                  type="button"
                  aria-label={`Archive ${type.name}`}
                  disabled={activeTypes.length <= 1}
                  onClick={() => archive(type.id)}
                  className={cn(
                    glass.focusRing,
                    "grid size-8 shrink-0 place-items-center rounded-lg text-white/60 opacity-0 transition hover:bg-white/10 hover:text-white focus-visible:opacity-100 group-hover:opacity-100 disabled:hidden [@media(hover:none)]:opacity-100",
                  )}
                >
                  <XIcon className="size-4" />
                </button>
              </li>
            );
          })}
        </ul>

        <form
          onSubmit={onAdd}
          className="mt-2 flex items-center gap-2 border-t border-white/10 pt-2"
        >
          <Input
            value={newName}
            onChange={(event) => {
              setNewName(event.target.value);
              setError(null);
            }}
            maxLength={MAX_TYPE_NAME_LENGTH}
            placeholder="Add type, e.g. Programming"
            aria-label="New learning type"
            aria-invalid={error !== null}
            className="h-9 border-white/10 bg-white/5 focus-visible:border-white/30"
          />
          <Button type="submit" size="sm">
            Add
          </Button>
        </form>
        {error && (
          <p role="alert" className="mt-1 px-1 text-xs text-red-300">
            {ADD_ERRORS[error]}
          </p>
        )}
      </PopoverContent>
    </Popover>
  );
};
