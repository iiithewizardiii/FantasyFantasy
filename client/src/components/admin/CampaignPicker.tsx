import { useQuery } from "@tanstack/react-query";
import { GameCampaign } from "@shared/schema";
import { adminQueryKeys } from "@/lib/admin-helpers";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

interface CampaignPickerProps {
  value?: number;
  onValueChange: (value: number) => void;
  placeholder?: string;
  disabled?: boolean;
}

export function CampaignPicker({ value, onValueChange, placeholder = "Select campaign", disabled }: CampaignPickerProps) {
  const { data: campaigns, isLoading } = useQuery<GameCampaign[]>({
    queryKey: adminQueryKeys.campaigns(),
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
      <SelectTrigger data-testid="select-campaign">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {campaigns?.map((campaign) => (
          <SelectItem key={campaign.id} value={campaign.id.toString()}>
            {campaign.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
