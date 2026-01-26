import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Character, Ability, Trait } from "@shared/schema";

interface CharacterPreviewModalProps {
  characterId: number | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function CharacterPreviewModal({ characterId, isOpen, onClose }: CharacterPreviewModalProps) {
  const { data: character, isLoading, isError } = useQuery<Character>({
    queryKey: [`/api/characters/${characterId}`],
    enabled: isOpen && characterId !== null,
    staleTime: 30000,
  });

  const { data: abilities = [] } = useQuery<Ability[]>({
    queryKey: ["/api/abilities"],
    enabled: isOpen,
    staleTime: 60000,
  });

  const { data: traits = [] } = useQuery<Trait[]>({
    queryKey: ["/api/traits"],
    enabled: isOpen,
    staleTime: 60000,
  });

  const getAbilityName = (abilityId: string | number) => {
    const id = typeof abilityId === 'string' ? parseInt(abilityId, 10) : abilityId;
    const ability = abilities.find(a => a.id === id);
    return ability ? ability.name : `Ability #${id}`;
  };

  const getTraitName = (traitId: string | number) => {
    const id = typeof traitId === 'string' ? parseInt(traitId, 10) : traitId;
    const trait = traits.find(t => t.id === id);
    return trait ? trait.name : `Trait #${id}`;
  };

  const defaultPortrait = "https://images.unsplash.com/photo-1589656966895-2f33e7653819?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&h=200";
  const backgroundImage = "https://images.unsplash.com/photo-1518562180175-34a163b1a9a6?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=200";

  const hpPercentage = character && character.maxHp > 0 
    ? Math.max(0, Math.min(100, (character.currentHp / character.maxHp) * 100)) 
    : 0;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md p-0 overflow-hidden bg-background border-2 border-secondary/50">
        {isLoading ? (
          <div className="p-8 flex items-center justify-center">
            <div className="animate-pulse text-foreground/60 font-medieval">Loading character...</div>
          </div>
        ) : isError || !character ? (
          <div className="p-8 flex items-center justify-center">
            <div className="text-destructive font-ui">Failed to load character</div>
          </div>
        ) : (
          <div className="fantasy-border-inner">
            <div className="relative">
              <div className="h-28 bg-cover bg-center" style={{ backgroundImage: `url('${backgroundImage}')` }}></div>
              
              <div className="absolute bottom-0 left-0 w-full p-3 bg-gradient-to-t from-background to-transparent">
                <div className="flex items-end space-x-3">
                  <img 
                    className="w-16 h-16 rounded-lg border-2 border-secondary object-cover" 
                    src={character.portrait || defaultPortrait} 
                    alt="Character portrait" 
                  />
                  <div>
                    <h3 className="text-xl font-medieval text-foreground">
                      {character.name || "Unnamed Character"}
                    </h3>
                    <div className="flex items-center text-sm text-foreground/80 font-ui">
                      <span>{character.race || "Unknown"}</span>
                      <span className="mx-1">•</span>
                      <span>{character.sex || "Unknown"}</span>
                      <span className="mx-1">•</span>
                      <span>{character.class || "Unknown"}</span>
                      <span className="mx-1">•</span>
                      <span>Lvl {character.level || 1}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="p-4">
              {character.faction && (
                <div className="mb-4 flex items-center">
                  <span className="px-2 py-1 bg-primary/20 rounded text-primary text-xs font-ui">
                    <i className="fas fa-crown mr-1"></i>
                    {character.faction}
                  </span>
                </div>
              )}
              
              <div className="mb-4">
                <div className="flex justify-between items-center text-xs font-ui mb-1">
                  <span className="text-foreground/80">HP</span>
                  <span className="text-foreground">
                    {character.currentHp || 0}/{character.maxHp || 0}
                  </span>
                </div>
                <div className="w-full h-2 bg-background/50 rounded-full overflow-hidden border border-foreground/20">
                  <div className="h-full bg-accent" style={{ width: `${hpPercentage}%` }}></div>
                </div>
              </div>
              
              <div className="grid grid-cols-4 gap-2 mb-3">
                <div className="text-center">
                  <div className="w-10 h-10 rounded-full bg-primary/20 mx-auto flex items-center justify-center">
                    <span className="text-primary font-medieval text-sm">{character.strength}</span>
                  </div>
                  <span className="text-foreground/80 text-xs font-ui">STR</span>
                </div>
                <div className="text-center">
                  <div className="w-10 h-10 rounded-full bg-primary/20 mx-auto flex items-center justify-center">
                    <span className="text-primary font-medieval text-sm">{character.intelligence}</span>
                  </div>
                  <span className="text-foreground/80 text-xs font-ui">INT</span>
                </div>
                <div className="text-center">
                  <div className="w-10 h-10 rounded-full bg-primary/20 mx-auto flex items-center justify-center">
                    <span className="text-primary font-medieval text-sm">{character.awareness}</span>
                  </div>
                  <span className="text-foreground/80 text-xs font-ui">AWR</span>
                </div>
                <div className="text-center">
                  <div className="w-10 h-10 rounded-full bg-primary/20 mx-auto flex items-center justify-center">
                    <span className="text-primary font-medieval text-sm">{character.speed}</span>
                  </div>
                  <span className="text-foreground/80 text-xs font-ui">SPD</span>
                </div>
              </div>
              
              <div className="grid grid-cols-4 gap-2 mb-4">
                <div className="text-center">
                  <div className="w-10 h-10 rounded-full bg-primary/20 mx-auto flex items-center justify-center">
                    <span className="text-primary font-medieval text-sm">{character.charisma}</span>
                  </div>
                  <span className="text-foreground/80 text-xs font-ui">CHA</span>
                </div>
                <div className="text-center">
                  <div className="w-10 h-10 rounded-full bg-primary/20 mx-auto flex items-center justify-center">
                    <span className="text-primary font-medieval text-sm">{character.accuracy}</span>
                  </div>
                  <span className="text-foreground/80 text-xs font-ui">ACC</span>
                </div>
                <div className="text-center">
                  <div className="w-10 h-10 rounded-full bg-primary/20 mx-auto flex items-center justify-center">
                    <span className="text-primary font-medieval text-sm">{character.xFactor}</span>
                  </div>
                  <span className="text-foreground/80 text-xs font-ui">XF</span>
                </div>
                <div className="text-center">
                  <div className="w-10 h-10 rounded-full bg-primary/20 mx-auto flex items-center justify-center">
                    <span className="text-primary font-medieval text-sm">{character.constitution}</span>
                  </div>
                  <span className="text-foreground/80 text-xs font-ui">CON</span>
                </div>
              </div>
              
              <div className="mb-4">
                <h4 className="text-secondary font-medieval text-sm mb-2">Abilities</h4>
                {character.abilities && character.abilities.length > 0 ? (
                  <div className="space-y-1.5 max-h-32 overflow-y-auto">
                    {character.abilities.map((abilityId, index) => (
                      <div key={index} className="p-1.5 bg-primary/10 rounded flex items-center">
                        <i className="fas fa-bolt text-primary mr-2 text-xs"></i>
                        <span className="text-foreground text-sm font-ui">{getAbilityName(abilityId)}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-1.5 bg-primary/10 rounded flex items-center opacity-50">
                    <span className="text-foreground text-sm font-ui">No abilities</span>
                  </div>
                )}
              </div>
              
              <div>
                <h4 className="text-secondary font-medieval text-sm mb-2">Traits</h4>
                {character.traits && character.traits.length > 0 ? (
                  <div className="space-y-1.5 max-h-32 overflow-y-auto">
                    {character.traits.map((traitId, index) => (
                      <div key={index} className="p-1.5 bg-primary/10 rounded flex items-center">
                        <i className="fas fa-scroll text-primary mr-2 text-xs"></i>
                        <span className="text-foreground text-sm font-ui">{getTraitName(traitId)}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-1.5 bg-primary/10 rounded flex items-center opacity-50">
                    <span className="text-foreground text-sm font-ui">No traits</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
