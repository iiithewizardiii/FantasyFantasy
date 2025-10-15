import { useQuery } from "@tanstack/react-query";
import { Npc } from "@shared/schema";
import { adminQueryKeys } from "@/lib/admin-helpers";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

interface NpcPickerProps {
  value?: number;
  onValueChange: (value: number) => void;
  placeholder?: string;
  disabled?: boolean;
}

export function NpcPicker({ value, onValueChange, placeholder = "Select NPC", disabled }: NpcPickerProps) {
  const { data: npcs, isLoading } = useQuery<Npc[]>({
    queryKey: adminQueryKeys.npcs(),
  });

  if (isLoading) {
    return <Skeleton className="h-10 w-full" />;
  }

  return (
    <Select
      value={value?.toString()}
      onValueChange={(val) => onValueChange(parseInt(val))}
      disabled={disabled}
    >
      <SelectTrigger data-testid="select-npc">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {npcs?.map((npc) => (
          <SelectItem key={npc.id} value={npc.id.toString()}>
            {npc.name} (Lvl {npc.level} {npc.class})
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
