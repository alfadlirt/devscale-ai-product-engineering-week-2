import z from "zod";
import { createParsedCompletion } from "@anvia/core";
import * as readline from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { getModel, tavilyClient } from "../utils/anvia.js";

const CompanyCandidatesSchema = z.object({
  candidates: z.array(
    z.object({
      name: z.string().describe("Official or commonly known company name"),
      description: z.string().describe("One-line description"),
      confidence: z.enum(["high", "medium", "low"]),
    }),
  ),
});

const CompanyInformationSchema = z.object({
  company: z.string().describe("Legal Company Name"),
  shortProfile: z.string().describe("Company Short profile"),
  website: z.string().describe("Company Website URL"),
  industry: z
    .string()
    .describe("Industry of the company, put it with max 3 types of industry"),
});

async function main() {
  console.log("Company Researcher");

  const rl = readline.createInterface({ input: stdin, output: stdout });

  let selectedCompany: string | null = null;
  let searchResults: unknown = null;

  while (!selectedCompany) {
    // ask user for company name
    const rawInput = await rl.question("\ncompany name: ");

    // trim and sanitize input
    const companyName = rawInput
      .trim()
      .replace(/\s+/g, " ")
      .replace(/[^\w\s&.,'-]/g, "");

    const searchResult = await tavilyClient.search(
      `${companyName} company profile`,
      { searchDepth: "basic" },
    );

    if (!searchResult.results?.length) {
      console.log(
        `No information found for "${companyName}". Try a different name.`,
      );
      continue;
    }

    // identify company candidates from search results
    const match = await createParsedCompletion(getModel(), {
      instructions: `
        Identify real companies that match the user's search from the web results.
        Return distinct companies only. Mark confidence as:
        - high: clear match to the user query
        - medium: plausible match
        - low: weak or unrelated match
      `,
      input: `User query: "${companyName}"\n\nSearch results:\n${JSON.stringify(searchResult.results)}`,
      schema: CompanyCandidatesSchema,
    });

    const strong = match.data.candidates.filter((c) => c.confidence === "high");

    // single strong match — use it directly
    if (strong.length === 1) {
      selectedCompany = strong[0].name;
      searchResults = searchResult.results;
      break;
    }

    // no strong match found
    if (strong.length === 0) {
      console.log(
        `\nNo information found for "${companyName}". Try a different name.`,
      );
      continue;
    }

    // multiple strong matches return list of at least 3 options
    const picked = [...strong];
    for (const candidate of match.data.candidates) {
      if (picked.length >= 3) break;
      if (!picked.some((c) => c.name === candidate.name)) {
        picked.push(candidate);
      }
    }

    const labels = picked.map((c) => `${c.name} — ${c.description}`);
    const options = [...labels, "search for other name"];

    console.log(
      `\nSorry we can't find the company "${companyName}", do you mean one on this list?`,
    );
    options.forEach((option, index) => {
      console.log(`  ${index + 1}. ${option}`);
    });

    // let user select from the list
    let choice = "";
    while (true) {
      const answer = await rl.question("\nSelect (number): ");
      const index = Number.parseInt(answer.trim(), 10) - 1;
      if (index >= 0 && index < options.length) {
        choice = options[index];
        break;
      }
      console.log("Invalid selection. Try again.");
    }

    // restart from first step
    if (choice === "search for other name") {
      console.clear();
      console.log("Company Researcher");
      continue;
    }

    selectedCompany = choice.split(" — ")[0];
    searchResults = searchResult.results;
  }

  // extract company information
  const response = await createParsedCompletion(getModel(), {
    instructions:
      "Extract the key information (company name, short profile, website, industry) from the web search results for the selected company. If a field is missing, return 'NONE'.",
    input: `Company: ${selectedCompany}\n\nSearch results:\n${JSON.stringify(searchResults)}`,
    schema: CompanyInformationSchema,
  });

  const info = response.data;

  // print result
  console.log(
    [
      "",
      `Company: ${info.company}`,
      "",
      "Short Profile:",
      info.shortProfile,
      "",
      "Website:",
      info.website,
      "",
      "Industry:",
      info.industry,
      "",
    ].join("\n"),
  );

  rl.close();
}

main();
