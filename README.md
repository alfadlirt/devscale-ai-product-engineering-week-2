# DevScale AI Product Engineering — Week 2 Assignment

This is my submission for the **DevScale AI Product Engineering Week 2** assignment. The project implements three practical LLM use cases in TypeScript, each demonstrating a different pattern for building reliable AI-powered product flows.

## Cases

| Case | Problem | Approach |
|------|---------|----------|
| [Case 1](src/case-01/README.md) | Customer support: *"Why was I charged twice? Please fix it now."* | Classify intent (escalation vs. general), validate transaction data, create a support ticket or answer from a knowledge base |
| [Case 2](src/case-02/README.md) | Long meeting transcripts need decisions, risks, and action items | Chunk by semantic boundaries, analyze each chunk with confidence scoring, merge and deduplicate results |
| [Case 3](src/case-03/README.md) | User asks for a short company profile (website & industry) | Search with Tavily, resolve ambiguous matches interactively, extract structured company info with an LLM |

Each case has its own README with the detailed solution flow.

## Prerequisites

- **Node.js** 18+
- **pnpm** 11+ (enforced via `devEngines` in `package.json`)
- API keys:
  - `OPENROUTER_API_KEY` — required for all cases (LLM calls via [OpenRouter](https://openrouter.ai/))
  - `TAVILY_API_KEY` — required for Case 3 (web search via [Tavily](https://tavily.com/))

## Setup

```bash
pnpm install
```

Create a `.env` file in the project root:

```env
OPENROUTER_API_KEY=your_openrouter_key
TAVILY_API_KEY=your_tavily_key
```

## Running

Cases are run directly with `tsx` (no build step required):

```bash
# Case 1 — customer support intent routing & escalation
pnpm exec tsx src/case-01/index.ts

# Case 2 — meeting transcript summarization
pnpm exec tsx src/case-02/index.ts

# Case 3 — interactive company profile lookup
pnpm exec tsx src/case-03/index.ts
```

**Case 1** ships with a sample escalation scenario (`"why i got charged twice?, please fix it now!"`). Uncomment the other `issue` examples in `src/case-01/index.ts` to test general queries or out-of-scope questions.

**Case 2** reads `./src/case-02/transcript-example.md` by default. Pass a different file path by editing the `main()` call at the bottom of `src/case-02/index.ts`.

**Case 3** prompts for a company name in the terminal and walks through candidate disambiguation when needed.

## Project Structure

```
assignment-w2d2/
├── src/
│   ├── case-01/          # Customer support agent
│   │   ├── index.ts
│   │   └── README.md
│   ├── case-02/          # Meeting transcript analyzer
│   │   ├── index.ts
│   │   ├── transcript-example.md
│   │   └── README.md
│   ├── case-03/          # Company profile researcher
│   │   ├── index.ts
│   │   └── README.md
│   ├── utils/
│   │   └── anvia.ts      # Shared OpenRouter + Tavily client setup
│   └── textcleaner.ts    # Utility for cleaning YouTube-style transcript timestamps
├── tsconfig.json
├── package.json
└── pnpm-lock.yaml
```

## Technology Stack

- **TypeScript** — strict mode, ESM (`NodeNext`)
- **Anvia** (`@anvia/core`, `@anvia/openai`) — structured LLM completions with Zod schemas
- **Zod** — runtime validation for LLM outputs (intent, tickets, chunk analysis, company info)
- **Tavily** — web search for company research (Case 3)
- **OpenRouter** — LLM provider (default model: `gpt-5-nano`)
- **tsx** — run TypeScript directly without a compile step

## Design Notes

- **Structured outputs** — LLM responses are parsed into Zod schemas rather than free-form text, making downstream logic predictable.
- **Confidence gates** — Case 2 re-analyzes chunks when confidence falls below 0.7, and re-summarizes the full result if quality is low.
- **Intent routing** — Case 1 separates urgent escalation paths (ticket creation + transaction validation) from general FAQ answers grounded in a knowledge base.
- **Human-in-the-loop** — Case 3 asks the user to pick among ambiguous company matches before extracting the final profile.

## License

MIT
