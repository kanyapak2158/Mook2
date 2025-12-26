
import { GoogleGenAI } from "@google/genai";

export async function generateBroadcastSummary(broadcasts: any[]) {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const model = "gemini-3-flash-preview";
  const prompt = `
    Given the following recent company broadcasts, create a short, professional, and encouraging summary for the dashboard:
    ${JSON.stringify(broadcasts)}
    
    Format the output as a simple paragraph. Keep it under 50 words. Focus on tone: positive and clear.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt
    });
    return response.text;
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Welcome back! Check out the latest broadcasts for updates.";
  }
}

export async function reverseGeocodeWithAI(lat: number, lng: number) {
  // สร้าง Instance ใหม่ทุกครั้งเพื่อให้ใช้ API Key ที่ถูกต้องล่าสุด
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const model = "gemini-3-flash-preview";
  
  // Prompt ที่เน้นย้ำให้ตอบเฉพาะชื่อสถานที่ในไทย
  const prompt = `The user is at coordinates ${lat}, ${lng} in Thailand. 
  Identify the location and return ONLY the 'District, Province' in Thai or English.
  Example: 'เมืองชลบุรี, ชลบุรี' or 'Bang Na, Bangkok'. 
  Do not include coordinates, do not include 'lat' or 'lng', just the names.`;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt
    });
    
    const result = response.text?.trim();
    // ตรวจสอบว่าผลลัพธ์ที่ได้ไม่ใช่พิกัดตัวเลข
    if (result && result.length > 3 && !result.includes('13.') && !result.includes('100.')) {
      return result;
    }
    return "ประเทศไทย (ระบุตำแหน่งได้แล้ว)";
  } catch (error) {
    console.error("Geocode Error:", error);
    return "ประเทศไทย";
  }
}
