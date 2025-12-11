
import { GoogleGenAI } from "@google/genai";
import { DashboardData } from "../types";

// Helper to safeguard against missing API key without crashing the app immediately
const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.warn("API_KEY is missing. AI features will not work.");
    return null;
  }
  return new GoogleGenAI({ apiKey });
};

export const generateBusinessReport = async (data: DashboardData): Promise<string>  => {
  const ai = getClient();
  if (!ai) return "API Key missing. Unable to generate report.";

  const prompt = `
    Act as a senior business intelligence consultant for 'JUNO', a design agency.
    Analyze the following JSON data which mirrors our ClickUp structure.
    
    Data:
    ${JSON.stringify(data)}

    Key Metrics available:
    - Projects split by Labor Cost (Time Tracking * Rate) vs Material Cost (Expense Lists).
    - Employees distinguished as 'Internal' vs 'Contractor'.
    - Profit Margins calculated per project.

    Provide a concise, futuristic executive summary.
    Focus on:
    1. True Profitability (Are high-revenue projects actually profitable after labor?).
    2. Contractor vs Internal efficiency.
    3. Expense Anomalies (High material costs).
    
    IMPORTANT FORMATTING RULES:
    - Do NOT use Markdown characters like asterisks (**), hashes (#), or backticks.
    - Do NOT use bolding syntax.
    - Use UPPERCASE for section headers.
    - Use simple hyphens (-) for lists.
    - Keep the output clean, plain text that is easy to read.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return response.text || "No insights generated.";
  } catch (error) {
    console.error("Error generating report:", error);
    return "Error generating report. Please check your API configuration.";
  }
};

export const askCustomQuery = async (query: string, data: DashboardData): Promise<string> => {
  const ai = getClient();
  if (!ai) return "API Key missing.";

  const prompt = `
    Context: You are the AI interface for 'JUNO', a design agency dashboard.
    Current Data Status: ${JSON.stringify(data)}
    
    User Query: "${query}"
    
    Answer the user's question based strictly on the data provided. 
    If they ask about costs, distinguish between Labor (Time) and Materials (Expenses).
    Keep answers short (under 50 words) and data-driven.
    
    IMPORTANT: Do NOT use Markdown formatting (no asterisks or bolding). Return plain text only.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return response.text || "I couldn't retrieve that information.";
  } catch (error) {
    console.error(error);
    return "System error processing query.";
  }
};
