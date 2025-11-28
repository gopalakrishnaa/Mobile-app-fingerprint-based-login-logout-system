import { GoogleGenAI } from "@google/genai";
import { AttendanceLog, Worker } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateSiteReport = async (logs: AttendanceLog[], workers: Worker[]): Promise<string> => {
  if (logs.length === 0) return "No attendance data available to analyze.";

  const today = new Date().toLocaleDateString();
  
  // Calculate raw stats
  const distinctWorkers = new Set(logs.map(l => l.workerId)).size;
  const activeWorkerIds = Array.from(new Set(logs.map(l => l.workerId)));
  
  // Create a summary of who worked and their KYC status
  const workerSummaries = activeWorkerIds.map(id => {
    const worker = workers.find(w => w.id === id);
    const workerLogs = logs.filter(l => l.workerId === id);
    const login = workerLogs.find(l => l.type === 'LOGIN');
    const logout = workerLogs.find(l => l.type === 'LOGOUT');
    
    return `
      Name: ${worker?.name || 'Unknown'}
      Role: ${worker?.role}
      KYC Verified: ${worker?.isVerified ? 'Yes' : 'NO (Risk)'}
      Time In: ${login ? new Date(login.timestamp).toLocaleTimeString() : 'N/A'}
      Time Out: ${logout ? new Date(logout.timestamp).toLocaleTimeString() : 'Still working'}
      Daily Wage: ₹${worker?.dailyWage || 0}
    `;
  }).join('\n---\n');

  const prompt = `
    You are a construction site manager assistant helping a contractor with payroll and compliance.
    
    Date: ${today}
    Total Workers Present: ${distinctWorkers}
    
    Worker Details:
    ${workerSummaries}

    Please provide a structured daily report:
    1. **Attendance Summary**: Brief overview of who is on site.
    2. **Payroll Estimate**: Estimate total payout due for today based on the workers present (assuming full day).
    3. **Compliance Alert**: Flag any workers who are NOT KYC Verified (High priority for PF benefits).
    4. **Safety/Ops Note**: One generic safety tip or operational encouragement.
    
    Keep it concise and professional.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    
    return response.text || "Could not generate report.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Error generating AI report. Please check API key connection.";
  }
};