import { useQuery } from "@tanstack/react-query";
import { GameQuest } from "@shared/schema";
import { adminQueryKeys } from "@/lib/admin-helpers";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

interface QuestPickerProps {
  value?: number;
  onValueChange: (value: number) => void;
  campaignId?: number;
  placeholder?: string;
  disabled?: boolean;
}

export function QuestPicker({ value, onValueChange, campaignId, placeholder = "Select quest", disabled }: QuestPickerProps) {
  const { data: quests, isLoading } = useQuery<GameQuest[]>({
    queryKey: adminQueryKeys.quests(campaignId),
    queryFn: async () => {
      const url = campaignId 
        ? `/api/ai-rpg/quests?campaignId=${campaignId}` 
        : '/api/ai-rpg/quests';
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch quests');
      return res.json();
    },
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
      <SelectTrigger data-testid="select-quest">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {quests?.map((quest) => (
          <SelectItem key={quest.id} value={quest.id.toString()}>
            {quest.name} ({quest.type})
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
