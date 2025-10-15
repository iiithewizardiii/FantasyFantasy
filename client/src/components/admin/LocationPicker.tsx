import { useQuery } from "@tanstack/react-query";
import { GameLocation } from "@shared/schema";
import { adminQueryKeys } from "@/lib/admin-helpers";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

interface LocationPickerProps {
  value?: number;
  onValueChange: (value: number) => void;
  campaignId?: number;
  placeholder?: string;
  disabled?: boolean;
}

export function LocationPicker({ value, onValueChange, campaignId, placeholder = "Select location", disabled }: LocationPickerProps) {
  const { data: locations, isLoading } = useQuery<GameLocation[]>({
    queryKey: adminQueryKeys.locations(campaignId),
    queryFn: async () => {
      const url = campaignId 
        ? `/api/ai-rpg/locations?campaignId=${campaignId}` 
        : '/api/ai-rpg/locations';
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch locations');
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
      <SelectTrigger data-testid="select-location">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {locations?.map((location) => (
          <SelectItem key={location.id} value={location.id.toString()}>
            {location.name} ({location.type})
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
