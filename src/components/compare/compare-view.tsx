"use client";

import { useState } from "react";
import { PageTitle } from "@/components/common/states";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PlayerCompareView } from "./player-compare";
import { TeamCompareView } from "./team-compare";

export function CompareView() {
  const [tab, setTab] = useState("teams");
  return (
    <div>
      <PageTitle hint="Head-to-head records and career numbers, from the matches we track.">Compare</PageTitle>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="teams">Teams</TabsTrigger>
          <TabsTrigger value="players">Players</TabsTrigger>
        </TabsList>
        <TabsContent value="teams">
          <TeamCompareView />
        </TabsContent>
        <TabsContent value="players">
          <PlayerCompareView />
        </TabsContent>
      </Tabs>
    </div>
  );
}
