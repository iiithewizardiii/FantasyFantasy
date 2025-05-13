import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Character } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getRandomElementFromArray } from "@/lib/utils";

export default function BreedingPage() {
  const [maleCharacterId, setMaleCharacterId] = useState<string | null>(null);
  const [femaleCharacterId, setFemaleCharacterId] = useState<string | null>(null);
  const [breedingResult, setBreedingResult] = useState<string | null>(null);

  // Fetch all characters
  const { data: characters = [], isLoading, isError } = useQuery<Character[]>({
    queryKey: ["/api/characters"],
  });

  // Filter characters by sex
  const maleCharacters = characters.filter(char => (char.sex || "Male") === "Male");
  const femaleCharacters = characters.filter(char => (char.sex || "Male") === "Female");

  // Get selected characters
  const selectedMale = maleCharacterId && maleCharacterId !== "none" ? 
    characters.find(char => char.id.toString() === maleCharacterId) : null;
  const selectedFemale = femaleCharacterId && femaleCharacterId !== "none" ? 
    characters.find(char => char.id.toString() === femaleCharacterId) : null;

  // Handle breeding
  const handleBreed = () => {
    if (selectedMale && selectedFemale) {
      const randomSex = getRandomElementFromArray(["Boy", "Girl"]);
      setBreedingResult(`A Baby ${randomSex}!`);
    }
  };

  // Reset selections and result
  const handleReset = () => {
    setMaleCharacterId(null);
    setFemaleCharacterId(null);
    setBreedingResult(null);
  };

  const DEFAULT_PORTRAIT = "https://images.unsplash.com/photo-1589656966895-2f33e7653819?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&h=200";

  if (isLoading) {
    return (
      <div className="p-6 text-center">
        <div className="animate-pulse text-xl text-foreground/60 font-medieval">Loading characters...</div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-6 text-center">
        <div className="text-xl text-destructive font-medieval">Error loading characters</div>
        <p className="text-foreground/60 mt-2">Please try again later</p>
      </div>
    );
  }

  return (
    <div className="container py-8">
      <h1 className="text-3xl font-bold tracking-tight mb-6">Character Breeding</h1>
      
      <div className="mb-8">
        <p className="text-foreground/80 mb-4">
          Select a male and female character to breed together and create a new character.
        </p>
      </div>

      {/* Character Selection */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
        {/* Male Character Selection */}
        <div>
          <h2 className="text-xl font-medieval text-secondary mb-4">Select Male Character</h2>
          <Select value={maleCharacterId || "none"} onValueChange={setMaleCharacterId}>
            <SelectTrigger className="w-full px-3 py-2 rounded fantasy-input font-ui">
              <SelectValue placeholder="Choose a male character" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">None</SelectItem>
              {maleCharacters.map((char) => (
                <SelectItem key={char.id} value={char.id.toString()}>
                  {char.name} (Lvl {char.level} {char.race} {char.class})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {selectedMale && (
            <Card className="mt-4">
              <CardHeader>
                <CardTitle>{selectedMale.name}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center space-x-4">
                  <img 
                    src={selectedMale.portrait || DEFAULT_PORTRAIT} 
                    alt={selectedMale.name}
                    className="w-20 h-20 rounded-md object-cover border border-primary/30"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = DEFAULT_PORTRAIT;
                    }}
                  />
                  <div>
                    <div className="text-sm text-foreground/80">
                      <div>Race: {selectedMale.race}</div>
                      <div>Class: {selectedMale.class}</div>
                      <div>Level: {selectedMale.level}</div>
                      <div>Faction: {selectedMale.faction}</div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Female Character Selection */}
        <div>
          <h2 className="text-xl font-medieval text-secondary mb-4">Select Female Character</h2>
          <Select value={femaleCharacterId || "none"} onValueChange={setFemaleCharacterId}>
            <SelectTrigger className="w-full px-3 py-2 rounded fantasy-input font-ui">
              <SelectValue placeholder="Choose a female character" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">None</SelectItem>
              {femaleCharacters.map((char) => (
                <SelectItem key={char.id} value={char.id.toString()}>
                  {char.name} (Lvl {char.level} {char.race} {char.class})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {selectedFemale && (
            <Card className="mt-4">
              <CardHeader>
                <CardTitle>{selectedFemale.name}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center space-x-4">
                  <img 
                    src={selectedFemale.portrait || DEFAULT_PORTRAIT} 
                    alt={selectedFemale.name}
                    className="w-20 h-20 rounded-md object-cover border border-primary/30"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = DEFAULT_PORTRAIT;
                    }}
                  />
                  <div>
                    <div className="text-sm text-foreground/80">
                      <div>Race: {selectedFemale.race}</div>
                      <div>Class: {selectedFemale.class}</div>
                      <div>Level: {selectedFemale.level}</div>
                      <div>Faction: {selectedFemale.faction}</div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-center space-x-4 mt-8">
        <Button 
          onClick={handleBreed} 
          disabled={!selectedMale || !selectedFemale}
          className="px-8 py-2"
        >
          Breed Characters
        </Button>

        <Button 
          onClick={handleReset} 
          variant="outline"
          className="px-8 py-2"
        >
          Reset
        </Button>
      </div>

      {/* Breeding Result */}
      {breedingResult && (
        <div className="mt-8 text-center">
          <Card className="max-w-md mx-auto bg-primary/10 border-primary/30">
            <CardContent className="pt-6">
              <h3 className="text-2xl font-medieval text-primary mb-2">Breeding Result</h3>
              <p className="text-xl font-ui">{breedingResult}</p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}