// Query key helpers for consistent cache invalidation
export const adminQueryKeys = {
  campaigns: () => ['/api/ai-rpg/campaigns'] as const,
  campaign: (id: number) => ['/api/ai-rpg/campaigns', id] as const,
  
  locations: (campaignId?: number) => 
    campaignId 
      ? ['/api/ai-rpg/locations', { campaignId }] as const
      : ['/api/ai-rpg/locations'] as const,
  location: (id: number) => ['/api/ai-rpg/locations', id] as const,
  
  quests: (campaignId?: number) => 
    campaignId 
      ? ['/api/ai-rpg/quests', { campaignId }] as const
      : ['/api/ai-rpg/quests'] as const,
  quest: (id: number) => ['/api/ai-rpg/quests', id] as const,
  
  encounters: (locationId?: number) => 
    locationId 
      ? ['/api/ai-rpg/encounters', { locationId }] as const
      : ['/api/ai-rpg/encounters'] as const,
  encounter: (id: number) => ['/api/ai-rpg/encounters', id] as const,
  
  dialogues: (npcId?: number, questId?: number) => {
    const params: Record<string, number> = {};
    if (npcId) params.npcId = npcId;
    if (questId) params.questId = questId;
    return Object.keys(params).length > 0
      ? ['/api/ai-rpg/dialogues', params] as const
      : ['/api/ai-rpg/dialogues'] as const;
  },
  dialogue: (id: number) => ['/api/ai-rpg/dialogues', id] as const,
  
  achievements: () => ['/api/ai-rpg/achievements'] as const,
  achievement: (id: number) => ['/api/ai-rpg/achievements', id] as const,
  
  npcs: () => ['/api/npcs'] as const,
};

// Helper to invalidate related caches
export async function invalidateAdminCaches(
  queryClient: any,
  resources: ('campaigns' | 'locations' | 'quests' | 'encounters' | 'dialogues' | 'achievements')[]
) {
  const promises = resources.map(resource => {
    switch (resource) {
      case 'campaigns':
        return queryClient.invalidateQueries({ queryKey: ['/api/ai-rpg/campaigns'] });
      case 'locations':
        return queryClient.invalidateQueries({ queryKey: ['/api/ai-rpg/locations'] });
      case 'quests':
        return queryClient.invalidateQueries({ queryKey: ['/api/ai-rpg/quests'] });
      case 'encounters':
        return queryClient.invalidateQueries({ queryKey: ['/api/ai-rpg/encounters'] });
      case 'dialogues':
        return queryClient.invalidateQueries({ queryKey: ['/api/ai-rpg/dialogues'] });
      case 'achievements':
        return queryClient.invalidateQueries({ queryKey: ['/api/ai-rpg/achievements'] });
    }
  });
  
  await Promise.all(promises);
}
