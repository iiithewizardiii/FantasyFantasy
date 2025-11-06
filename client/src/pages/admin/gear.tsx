import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export function AdminGear() {
  return (
    <div className="container mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Gear Management</h1>
        <p className="text-muted-foreground">
          Manage weapon, armor, and item configurations for the Gear Generator
        </p>
      </div>

      {/* Weapon Section */}
      <Card>
        <CardHeader>
          <CardTitle>Weapon</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Modifier */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Modifier</CardTitle>
              </CardHeader>
              <CardContent>
                <Button 
                  className="w-full" 
                  data-testid="button-create-weapon-modifier"
                  onClick={() => {}}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create
                </Button>
              </CardContent>
            </Card>

            {/* Prefix */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Prefix</CardTitle>
              </CardHeader>
              <CardContent>
                <Button 
                  className="w-full" 
                  data-testid="button-create-weapon-prefix"
                  onClick={() => {}}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create
                </Button>
              </CardContent>
            </Card>

            {/* Item */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Item</CardTitle>
              </CardHeader>
              <CardContent>
                <Button 
                  className="w-full" 
                  data-testid="button-create-weapon-item"
                  onClick={() => {}}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create
                </Button>
              </CardContent>
            </Card>

            {/* Suffix */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Suffix</CardTitle>
              </CardHeader>
              <CardContent>
                <Button 
                  className="w-full" 
                  data-testid="button-create-weapon-suffix"
                  onClick={() => {}}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create
                </Button>
              </CardContent>
            </Card>

            {/* Legendary */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Legendary</CardTitle>
              </CardHeader>
              <CardContent>
                <Button 
                  className="w-full" 
                  data-testid="button-create-weapon-legendary"
                  onClick={() => {}}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create
                </Button>
              </CardContent>
            </Card>

            {/* Radiant */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Radiant</CardTitle>
              </CardHeader>
              <CardContent>
                <Button 
                  className="w-full" 
                  data-testid="button-create-weapon-radiant"
                  onClick={() => {}}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create
                </Button>
              </CardContent>
            </Card>
          </div>
        </CardContent>
      </Card>

      {/* Armor Section */}
      <Card>
        <CardHeader>
          <CardTitle>Armor</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Modifier */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Modifier</CardTitle>
              </CardHeader>
              <CardContent>
                <Button 
                  className="w-full" 
                  data-testid="button-create-armor-modifier"
                  onClick={() => {}}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create
                </Button>
              </CardContent>
            </Card>

            {/* Prefix */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Prefix</CardTitle>
              </CardHeader>
              <CardContent>
                <Button 
                  className="w-full" 
                  data-testid="button-create-armor-prefix"
                  onClick={() => {}}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create
                </Button>
              </CardContent>
            </Card>

            {/* Item */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Item</CardTitle>
              </CardHeader>
              <CardContent>
                <Button 
                  className="w-full" 
                  data-testid="button-create-armor-item"
                  onClick={() => {}}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create
                </Button>
              </CardContent>
            </Card>

            {/* Suffix */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Suffix</CardTitle>
              </CardHeader>
              <CardContent>
                <Button 
                  className="w-full" 
                  data-testid="button-create-armor-suffix"
                  onClick={() => {}}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create
                </Button>
              </CardContent>
            </Card>

            {/* Legendary */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Legendary</CardTitle>
              </CardHeader>
              <CardContent>
                <Button 
                  className="w-full" 
                  data-testid="button-create-armor-legendary"
                  onClick={() => {}}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create
                </Button>
              </CardContent>
            </Card>

            {/* Radiant */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Radiant</CardTitle>
              </CardHeader>
              <CardContent>
                <Button 
                  className="w-full" 
                  data-testid="button-create-armor-radiant"
                  onClick={() => {}}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create
                </Button>
              </CardContent>
            </Card>
          </div>
        </CardContent>
      </Card>

      {/* Item Section */}
      <Card>
        <CardHeader>
          <CardTitle>Item</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Modifier */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Modifier</CardTitle>
              </CardHeader>
              <CardContent>
                <Button 
                  className="w-full" 
                  data-testid="button-create-item-modifier"
                  onClick={() => {}}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create
                </Button>
              </CardContent>
            </Card>

            {/* Prefix */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Prefix</CardTitle>
              </CardHeader>
              <CardContent>
                <Button 
                  className="w-full" 
                  data-testid="button-create-item-prefix"
                  onClick={() => {}}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create
                </Button>
              </CardContent>
            </Card>

            {/* Item */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Item</CardTitle>
              </CardHeader>
              <CardContent>
                <Button 
                  className="w-full" 
                  data-testid="button-create-item-item"
                  onClick={() => {}}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create
                </Button>
              </CardContent>
            </Card>

            {/* Suffix */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Suffix</CardTitle>
              </CardHeader>
              <CardContent>
                <Button 
                  className="w-full" 
                  data-testid="button-create-item-suffix"
                  onClick={() => {}}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create
                </Button>
              </CardContent>
            </Card>

            {/* Legendary */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Legendary</CardTitle>
              </CardHeader>
              <CardContent>
                <Button 
                  className="w-full" 
                  data-testid="button-create-item-legendary"
                  onClick={() => {}}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create
                </Button>
              </CardContent>
            </Card>

            {/* Radiant */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Radiant</CardTitle>
              </CardHeader>
              <CardContent>
                <Button 
                  className="w-full" 
                  data-testid="button-create-item-radiant"
                  onClick={() => {}}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create
                </Button>
              </CardContent>
            </Card>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
