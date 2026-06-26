import type { AiClassification } from "./types";

export async function classifyRequirement(
  requirement: string
): Promise<AiClassification | null> {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return null;
  }

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              'You classify sales leads. Respond with JSON only: {"category": "<short category like Enterprise, SMB, Support, Product Demo>", "priority": "High"|"Medium"|"Low"}. High = urgent budget/timeline, Medium = clear need, Low = general inquiry.',
          },
          {
            role: "user",
            content: `Classify this lead requirement:\n\n${requirement}`,
          },
        ],
      }),
    });

    if (!response.ok) {
      console.error("OpenAI classification failed:", await response.text());
      return null;
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };

    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      return null;
    }

    const parsed = JSON.parse(content) as {
      category?: string;
      priority?: string;
    };

    const priority = parsed.priority;
    const validPriority =
      priority === "High" || priority === "Medium" || priority === "Low"
        ? priority
        : "Medium";

    return {
      category: parsed.category?.trim() || "General",
      priority: validPriority,
    };
  } catch (error) {
    console.error("AI classification error:", error);
    return null;
  }
}
