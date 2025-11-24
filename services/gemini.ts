import { GoogleGenAI, Modality } from "@google/genai";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export interface StoryResult {
  story: string;
}

export const generateStoryFromImage = async (base64Image: string, mimeType: string): Promise<StoryResult> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Image,
              mimeType: mimeType,
            },
          },
          {
            text: "Analyze the mood, lighting, and setting of this image. Then, acting as a master storyteller, ghostwrite a compelling, atmospheric opening paragraph to a story set in this world. The tone should match the image perfectly. Do not describe the image technically; just start the story.",
          },
        ],
      },
      config: {
        temperature: 0.9, // Creative output
      }
    });

    if (response.text) {
      return { story: response.text };
    }
    throw new Error("No text generated.");

  } catch (error) {
    console.error("Error generating story:", error);
    throw error;
  }
};

export const generateSpeechFromText = async (text: string): Promise<string | null> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Fenrir' }, // Deep, storytelling voice
          },
        },
      },
    });

    const audioPart = response.candidates?.[0]?.content?.parts?.[0];
    if (audioPart?.inlineData?.data) {
      return audioPart.inlineData.data;
    }
    return null;
  } catch (error) {
    console.error("Error generating speech:", error);
    throw error;
  }
};