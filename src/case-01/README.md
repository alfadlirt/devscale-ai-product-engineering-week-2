# CASE 1:

"A customer says why i got charged twice?, please fix it now" what should the AI decide before answering

## SOLUTION & FLOW:

### 1. Classify intent from user query

- Label intent as 'escalation' or 'general' issue

### 2. If escalation:

- Validate transaction is exist (using simple array)
- Create ticket, so the team should check it, give resolution & update the ticket progress
- Send ticket URL

### 3. If general:

- Answer only from knowledge base (using simple array)
