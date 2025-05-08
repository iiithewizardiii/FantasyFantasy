import { Button } from "@/components/ui/button";
import { CharacterList } from "@/components/character/CharacterList";
import { Link } from "wouter";

export default function CharactersPage() {
  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-medieval text-secondary">Characters</h1>
        <Link href="/characters/new">
          <Button className="bg-primary text-primary-foreground hover:bg-primary/80 transition">
            <i className="fas fa-plus mr-2"></i> Create Character
          </Button>
        </Link>
      </div>
      
      <CharacterList />
    </div>
  );
}
