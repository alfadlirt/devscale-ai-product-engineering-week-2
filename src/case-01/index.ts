import { getModel } from "../utils/anvia.js";
import { createParsedCompletion, createCompletion } from "@anvia/core";
import z from "zod";
import "dotenv/config";

const PromptIntentSchema = z.object({
  intent: z.enum(["escalation", "general"]),
  reason: z.string(),
});

const TicketCreateSchema = z.object({
  id: z.number(),
  ticket_no: z.string(),
  problem: z.string(),
  description: z.string(),
  severity: z.enum(["low", "medium", "high"]),
  category: z.enum(["payment", "account", "technical"]),
  status: z.enum(["open", "in_progress", "resolved", "closed"]),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const TicketAnalyzeSchema = z.object({
  problem: z.string(),
  description: z.string(),
  severity: z.enum(["low", "medium", "high"]),
  category: z.enum(["payment", "account", "technical"]),
});

interface UserIssueChat {
  userId: number;
  invoiceNo: string;
  chat: string;
}

const basicKnowledgeBase = [
  {
    id: "1",
    text: `
    problem: how to check billing history?
    answer: You can check billing history by logging in to your account and clicking on the billing history tab.
    `,
  },
  {
    id: "2",
    text: `
    problem: how to view receipts?
    answer: You can view receipts by logging in to your account and clicking on the receipts tab.
    `,
  },
];

async function main(issue: UserIssueChat) {
  const extractedIntent = await createParsedCompletion(getModel(), {
    instructions: `
        You are an intent classification agent responsible for routing user requests.
        Your task is to classify the user input into one of two categories:

        - "general"
        - "escalation"

        Rules:

        1. First, check the attached knowledge base.
        - If the user's request can be answered using the knowledge base, return "general".

        2. If the request cannot be answered using the knowledge base, determine whether it requires human intervention.

        3. Return "escalation" only if the request involves an issue that requires manual action, verification, or access that an AI cannot safely perform.

        Examples of escalation scenarios:
        - Billing disputes (e.g. duplicate charges, refund requests, unauthorized transactions)
        - Account ownership or identity verification
        - Account suspension or recovery
        - Security incidents or fraud reports
        - Requests that require modifying customer records or performing backend actions
        - Any high-impact issue that requires approval from a human team

        4. Do NOT escalate simple questions, informational requests, or issues that can be resolved using the knowledge base.

        Output requirements:
        - Return only one value: "general" or "escalation".
        - Do not provide explanations, reasoning, or additional text.
    `,
    input: `User input: "${issue.chat}"`,
    documents: basicKnowledgeBase,
    schema: PromptIntentSchema,
  });

  switch (extractedIntent.data.intent) {
    case "escalation":
      printResponse(
        "We sincerely apologize for the inconvenience. We're investigating your issue right away.",
      );

      if (!validateEscalation(issue.userId, issue.invoiceNo)) {
        printResponse("We're unable to proceed with your request.");
      }

      const ticket = await escalate(issue);

      printResponse(
        [
          `Thank you for reporting this. We've created ticket #${ticket.ticket_no}.`,
          "",
          "Ticket details:",
          `  • Ticket No:   ${ticket.ticket_no}`,
          `  • Problem:     ${ticket.problem}`,
          `  • Description: ${ticket.description}`,
          `  • Severity:    ${ticket.severity}`,
          `  • Category:    ${ticket.category}`,
          `  • Status:      ${ticket.status}`,
          `  • Created:     ${ticket.createdAt}`,
          `  • Updated:     ${ticket.updatedAt}`,
          "",
          "Our payment team will investigate and contact you within 24 hours.",
          `Track progress: ${ticket.ticket_no}`,
        ].join("\n"),
      );
      break;
    case "general":
      const response = await general(issue.chat);
      printResponse(response.text);
      break;
  }
}

function printResponse(response: string) {
  console.log(response);
}

async function escalate(issue: UserIssueChat) {
  const ticketAnalyzed = await createParsedCompletion(getModel(), {
    instructions:
      "You are a customer support specialist. Analyze problem, description, severity, and category from the user input",
    input: `User input: "${issue.chat}"`,
    schema: TicketAnalyzeSchema,
  });

  const ticket = {
    id: 1,
    ticket_no: "TKT-001",
    problem: ticketAnalyzed.data.problem,
    description: ticketAnalyzed.data.description,
    severity: ticketAnalyzed.data.severity,
    category: ticketAnalyzed.data.category,
    status: "open",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  return ticket;
}

function validateEscalation(userId: number, invoiceNo: string) {
  const simpleTransactionData = [
    {
      id: 123,
      userId: 1,
      invoiceNo: "INV121234",
      amount: 1200000,
      timestamp: "2026-06-21 10:00:00",
      status: "completed",
    },
  ];

  const transactionData = simpleTransactionData.find(
    (transaction) =>
      transaction.userId === userId && transaction.invoiceNo === invoiceNo,
  );

  if (!transactionData) return false;

  return true;
}

async function general(prompt: string) {
  const response = await createCompletion(getModel(), {
    instructions:
      "You are a general support assistant. Give a short helpful concise answer only based on available knowledge base. If the user input is not related to the knowledge base, return 'I'm sorry, I don't have information on that topic.'",
    input: `User input: "${prompt}"`,
    documents: basicKnowledgeBase,
  });

  return response;
}

/* available general issue: */
// const issue: UserIssueChat = {
//   userId: 1,
//   invoiceNo: "INV121234",
//   chat: "i got messing around checking my billing history, please help!",
// };

/* not available general issue -> need to escalate */
// const issue: UserIssueChat = {
//   userId: 1,
//   invoiceNo: "INV121234",
//   chat: "where to see status of my order?",
// };

/* need to escalate issue: */
const issue: UserIssueChat = {
  userId: 1,
  invoiceNo: "INV121234",
  chat: "why i got charged twice?, please fix it now!",
};

main(issue);
