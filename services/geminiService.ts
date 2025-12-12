import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.API_KEY || '';

// Initialize the client globally or inside the function if dynamic keys were needed (not the case here per instructions)
const ai = new GoogleGenAI({ apiKey });

export const generateHRAssistance = async (prompt: string, context: string): Promise<string> => {
  if (!apiKey) {
    return "API Key is missing. Please configure the environment.";
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `You are HURE CORE AI, an intelligent HR assistant for a staff management platform.
      
      Context of current user:
      ${context}

      User Query: ${prompt}

      Provide a helpful, professional, and concise response. If asked about schedules, suggest a format. If asked about policies, give general best practices.`,
      config: {
        systemInstruction: "You are a helpful HR assistant. Be concise and professional.",
      }
    });

    return response.text || "I couldn't generate a response at this time.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Sorry, I encountered an error processing your request.";
  }
};

export const analyzeDocument = async (file: File): Promise<string> => {
    if (!apiKey) return "API Key missing.";
    
    try {
        // Convert file to base64
        const reader = new FileReader();
        const base64Promise = new Promise<string>((resolve, reject) => {
            reader.onload = () => {
                const result = reader.result as string;
                // Remove data URL prefix (e.g., "data:image/jpeg;base64,")
                const base64 = result.split(',')[1];
                resolve(base64);
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
        
        const base64Data = await base64Promise;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash', // Using flash for speed/cost effectiveness on doc analysis
            contents: {
                parts: [
                    {
                        inlineData: {
                            mimeType: file.type,
                            data: base64Data
                        }
                    },
                    {
                        text: "Analyze this document. Is it a valid identification document (Passport, Driver's License, or ID Card)? Extract the name and expiration date if visible. Return JSON format."
                    }
                ]
            },
            config: {
                responseMimeType: "application/json"
            }
        });

        return response.text || "Could not analyze document.";
    } catch (error) {
        console.error("Document analysis failed:", error);
        return "Failed to analyze document.";
    }
}
