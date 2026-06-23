# CASE 2:

"receive long meetings transcript and need decision, risk, and action items"

## SOLUTION & FLOW:

### 1. Read transcript in markdown or plain text:

### 2. Chunk by semantic boundaries:

- Split at paragraph breaks (\n\n)
- Target chunk size: ~2000 characters
- Overlap: Include last 1-2 sentences of previous chunk at start of next
- Output: Array of chunks with IDs

### 3. Analyze & create summary per chunk:

- For each chunk:
  - analyze & create summary draft using LLM
  - evaluate analyze result with confidence score (0-1) using LLM
  - re-analyze using LLM if confidence < 0.7

### 4. Combine all chunks summary

- Extract all points: Decision, Risk, Action Items from all chunks
- Combine each points, remove duplicate or similar items using LLM
- Evaluate summary draft with original input with quality score (0-1) using LLM
- Re-analyze using LLM if confidence < 0.7 using LLM

### 5. Return final result
