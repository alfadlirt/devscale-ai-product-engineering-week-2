# CASE 3:

"user gives company name and ask for short company profile with website & industry"

## SOLUTION & FLOW:

### 1. Validate input:

- Check company_name is provided
- Trim whitespace & sanitize

### 2. Search for best match company candidate

- Search information about company using Tavily
- If there's more than 1 candidate, use LLM to analyze it and label it by confidence level (high ~ low)
- If strong match company > 1 let user choose at least 3 choices, if strong match == 1 proceed to next step

### 3. Extract company information from previous search result

- Analyze & extract to requested format: company name, short profile, website, industry; using LLM
