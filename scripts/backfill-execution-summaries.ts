import { db } from "../server/db";
import { scenarioExecutions } from "@shared/schema";
import { isNull } from "drizzle-orm";

interface ExecutionResult {
  overallWinner: 'side1' | 'side2' | 'tie';
  totalRounds?: number;
  matches?: Array<unknown>;
  side1?: Array<unknown>;
  side2?: Array<unknown>;
  scoringSummary?: {
    side1TotalPoints: number;
    side2TotalPoints: number;
  };
}

async function backfillExecutionSummaries() {
  console.log("Starting execution summary backfill...");

  const executions = await db.select().from(scenarioExecutions)
    .where(isNull(scenarioExecutions.summaryWinner));
  
  console.log(`Found ${executions.length} executions to backfill`);

  let successCount = 0;
  let errorCount = 0;

  for (const execution of executions) {
    try {
      const results = execution.results as ExecutionResult | null;
      
      if (!results) {
        console.log(`  Execution ${execution.id}: No results, skipping`);
        continue;
      }

      const summaryWinner = results.overallWinner === 'side1' ? 'Side 1' : 
                            results.overallWinner === 'side2' ? 'Side 2' : 'Tie';
      const summaryTotalRounds = results.totalRounds || results.matches?.length || 0;
      const summaryMatchCount = results.matches?.length || 
                                Math.min(results.side1?.length || 0, results.side2?.length || 0);
      const summarySide1Points = results.scoringSummary?.side1TotalPoints || 0;
      const summarySide2Points = results.scoringSummary?.side2TotalPoints || 0;

      await db.update(scenarioExecutions)
        .set({
          summaryWinner,
          summaryTotalRounds,
          summaryMatchCount,
          summarySide1Points,
          summarySide2Points,
        })
        .where(isNull(scenarioExecutions.summaryWinner));

      successCount++;
      console.log(`  Execution ${execution.id}: Updated (${summaryWinner}, ${summaryTotalRounds} rounds, ${summaryMatchCount} matches)`);
    } catch (error) {
      errorCount++;
      console.error(`  Execution ${execution.id}: Error - ${error}`);
    }
  }

  console.log(`\nBackfill complete:`);
  console.log(`  Success: ${successCount}`);
  console.log(`  Errors: ${errorCount}`);
}

backfillExecutionSummaries()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Backfill failed:", error);
    process.exit(1);
  });
