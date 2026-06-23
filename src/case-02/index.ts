import z from "zod";
import { createCompletion, createParsedCompletion } from "@anvia/core";
import fs from "fs";
import { getModel } from "../utils/anvia.js";

const ChunkAnalysisSchema = z.object({
  decisions: z.array(z.string()),
  risks: z.array(z.string()),
  actionItems: z.array(z.string()),
  confidence: z.number().min(0).max(1),
});

const DeduplicatedSchema = z.object({
  decisions: z.array(z.string()),
  risks: z.array(z.string()),
  actionItems: z.array(z.string()),
  summary: z.string(),
  quality: z.number().min(0).max(1),
});

type ChunkAnalysis = z.infer<typeof ChunkAnalysisSchema>;
type FinalSummary = z.infer<typeof DeduplicatedSchema>;

function chunkTranscript(text: string, maxSize: number = 2000): string[] {
  const paragraphs = text.split("\n\n").filter((p) => p.trim());
  const chunks: string[] = [];
  let current = "";

  for (const para of paragraphs) {
    const combined = current + "\n\n" + para;
    if (combined.length > maxSize && current) {
      chunks.push(current.trim());
      const lastSent = current.split(". ").slice(-1)[0];
      current = lastSent + ". " + para;
    } else {
      current = combined;
    }
  }

  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

async function analyzeChunk(
  chunkText: string,
  chunkId: number,
): Promise<ChunkAnalysis> {
  console.log(`\nChunk ${chunkId}: Analyzing...`);

  // draft analysis
  const draft = await createCompletion(getModel(), {
    instructions:
      "Extract decisions, risks, and action items from this meeting chunk. Be precise.",
    input: chunkText,
  });

  // evaluate the analysis
  const evaluation = await createParsedCompletion(getModel(), {
    instructions:
      "Validate the extraction. Check: (1) Are decisions clear? (2) Are risks realistic? (3) Are actions concrete? Return confidence 0-1.",
    input: `Transcript:\n${chunkText}\n\nExtraction:\n${draft.text}`,
    schema: ChunkAnalysisSchema,
  });

  let analysis = evaluation.data;

  // re-analyze if the confidence score is low
  if (analysis.confidence < 0.7) {
    console.log(`Re-analyze chunk analysis...`);
    const revision = await createCompletion(getModel(), {
      instructions:
        "Re-analyze this chunk more carefully. Focus on explicit decisions and actions only. Ignore speculation. Be more conservative, precise, and concise.",
      input: `Transcript:\n${chunkText}\n\nFirst attempt:\n${JSON.stringify(analysis)}\n\nBe more conservative, precise, and concise.`,
    });

    const revised = await createParsedCompletion(getModel(), {
      instructions: "Validate revised extraction.",
      input: `Transcript:\n${chunkText}\n\nRevised extraction:\n${revision.text}`,
      schema: ChunkAnalysisSchema,
    });

    analysis = revised.data;
    console.log(
      `Revised confidence: ${(analysis.confidence * 100).toFixed(0)}%`,
    );
  }

  return analysis;
}

async function summarizeChunksAnalysis(
  analyses: ChunkAnalysis[],
): Promise<FinalSummary> {
  // extract each analysis point
  const allDecisions = analyses.flatMap((a) => a.decisions);
  const allRisks = analyses.flatMap((a) => a.risks);
  const allActionItems = analyses.flatMap((a) => a.actionItems);

  const input = `
      DECISIONS (from all chunks):
      ${allDecisions.map((d) => `- ${d}`).join("\n")}

      RISKS:
      ${allRisks.map((r) => `- ${r}`).join("\n")}

      ACTION ITEMS:
      ${allActionItems.map((a) => `- ${a}`).join("\n")}

      Deduplicate similar items. Keep only distinct information. Write a 2-3 concise sentence summary.
  `;

  const draft = await createCompletion(getModel(), {
    instructions:
      "Combine and deduplicate these meeting items. Remove duplicates and similar items.",
    input,
  });

  // evaluate the summary
  const evaluation = await createParsedCompletion(getModel(), {
    instructions:
      "Validate the summarized result: (1) Are duplicates removed? (2) Is summary accurate? (3) Are lists complete? Score 0-1.",
    input: `Original input:\n${input}\n\nSummary result:\n${draft.text}`,
    schema: DeduplicatedSchema,
  });

  let result = evaluation.data;
  console.log(`Quality score: ${(result.quality * 100).toFixed(0)}%`);

  // re-syntesize if the quality score is low
  if (result.quality < 0.8) {
    console.log(`Re-syntesizing summary...`);

    const revision = await createCompletion(getModel(), {
      instructions:
        "Re-syntesize the summary more carefully. Remove true duplicates. Keep only distinct items. Write a crisp summary.",
      input: `${input}\n\nFirst attempt had issues. Improve it.\n\nFirst attempt:\n${JSON.stringify(result)}`,
    });

    const revised = await createParsedCompletion(getModel(), {
      instructions: "Validate revised synthesis.",
      input: `${input}\n\nRevised synthesis:\n${revision.text}`,
      schema: DeduplicatedSchema,
    });

    result = revised.data;
    console.log(
      `Revised summary quality: ${(result.quality * 100).toFixed(0)}%`,
    );
  }

  return result;
}

async function main(filePath: string) {
  console.log(`Reading ${filePath}...`);
  const transcript = fs.readFileSync(filePath, "utf-8");
  console.log(`Total ${transcript.length} characters\n`);

  // create chunks
  console.log("Chunking transcript...");
  const chunks = chunkTranscript(transcript, 2000);
  console.log(`Created ${chunks.length} chunks\n`);

  // analyze chunks
  const analyses = await Promise.all(
    chunks.map((chunk, i) => analyzeChunk(chunk, i + 1)),
  );

  // summarize chunks
  const result = await summarizeChunksAnalysis(analyses);

  console.log("Summary of the transcript\n");

  console.log("\n--> Summary:");
  console.log(result.summary);

  console.log("\n--> Decisions:");
  result.decisions.forEach((d, i) => console.log(`  ${i + 1}. ${d}`));

  console.log("\n--> Risks:");
  result.risks.forEach((r, i) => console.log(`  ${i + 1}. ${r}`));

  console.log("\n--> Action Items:");
  result.actionItems.forEach((a, i) => console.log(`  ${i + 1}. ${a}`));
}

main("./src/case-02/transcript-example.md");
