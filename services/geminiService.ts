import { GoogleGenAI, Type, Schema } from "@google/genai";
import { AIAnalysis } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const analysisSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    tags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Keywords describing the wedding photo (e.g., 'Bride', 'Groom', 'Cake', 'First Dance', 'Guests').",
    },
    rating: {
      type: Type.NUMBER,
      description: "A quality rating from 1 to 10 based on composition, focus, and lighting.",
    },
    suggestedFilename: {
      type: Type.STRING,
      description: "A descriptive filename for organizing (e.g., 'ceremony_ring_exchange.jpg').",
    },
    lightingCondition: {
      type: Type.STRING,
      description: "Short description of lighting (e.g., 'Low Light', 'Natural', 'Flash').",
    }
  },
  required: ["tags", "rating", "suggestedFilename", "lightingCondition"],
};

export const analyzePhoto = async (base64Image: string): Promise<AIAnalysis> => {
  try {
    // Strip header if present
    const parts = base64Image.split(',');
    const cleanBase64 = parts.length > 1 ? parts[1] : parts[0];

    if (!cleanBase64 || cleanBase64.length === 0) {
      throw new Error("Invalid base64 image data");
    }

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                mimeType: "image/jpeg",
                data: cleanBase64
              }
            },
            {
              text: "Analyze this wedding photo for a professional photographer's archive."
            }
          ]
        }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: analysisSchema,
        systemInstruction: "You are a professional wedding photography assistant. Analyze images for archiving. Be critical about rating. Use English for metadata.",
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");

    return JSON.parse(text) as AIAnalysis;
  } catch (error) {
    console.error("Gemini analysis failed:", error);
    // Return fallback data if AI fails
    return {
      tags: ["Unprocessed"],
      rating: 0,
      suggestedFilename: `img_${Date.now()}.jpg`,
      lightingCondition: "Unknown"
    };
  }
};