import { GoogleGenAI, Type } from "@google/genai";
import { GameStats, PolicyState, SimulationResponse } from "../types";

const createClient = () => {
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const generateTurnNarrative = async (
  year: number,
  prevStats: GameStats,
  currentStats: GameStats,
  policies: PolicyState
): Promise<SimulationResponse> => {
  const ai = createClient();
  
  const prompt = `
    Bertindaklah sebagai narator berita ekonomi dan penasihat presiden untuk game simulasi "Menteri Keuangan Indonesia".
    
    Tahun: ${year}
    
    Statistik Sebelumnya:
    - Pertumbuhan GDP: ${prevStats.gdpGrowth.toFixed(1)}%
    - Inflasi: ${prevStats.inflation.toFixed(1)}%
    - Utang/GDP: ${prevStats.debtToGdp.toFixed(1)}%
    - Kepuasan Publik: ${prevStats.publicSatisfaction.toFixed(1)}%
    
    Statistik Saat Ini (Setelah kebijakan pemain):
    - Pertumbuhan GDP: ${currentStats.gdpGrowth.toFixed(1)}%
    - Inflasi: ${currentStats.inflation.toFixed(1)}%
    - Utang/GDP: ${currentStats.debtToGdp.toFixed(1)}%
    - Kepuasan Publik: ${currentStats.publicSatisfaction.toFixed(1)}%
    
    Kebijakan Terpilih:
    - Pajak PPh: ${policies.taxIncome}%
    - Pajak Korporasi: ${policies.taxCorporate}%
    - Belanja Kesehatan: ${policies.spendingHealth} (skala 1-100)
    - Belanja Infrastruktur: ${policies.spendingInfrastructure} (skala 1-100)

    Berikan output JSON dengan format berikut:
    {
      "headline": "Judul berita utama koran nasional yang bombastis dan relevan (maks 10 kata).",
      "publicReaction": "Kutipan langsung dari warga atau pakar di media sosial tentang situasi ekonomi (maks 25 kata).",
      "advisorAnalysis": "Saran singkat dari staf ahli menteri tentang apa yang perlu diperbaiki (maks 30 kata)."
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
            type: Type.OBJECT,
            properties: {
                headline: { type: Type.STRING },
                publicReaction: { type: Type.STRING },
                advisorAnalysis: { type: Type.STRING }
            }
        }
      }
    });

    const jsonText = response.text || "{}";
    return JSON.parse(jsonText) as SimulationResponse;
  } catch (error) {
    console.error("Gemini API Error:", error);
    return {
      headline: "Ekonomi Mengalami Gejolak Tak Terduga",
      publicReaction: "Masyarakat menunggu kepastian dari pemerintah.",
      advisorAnalysis: "Sistem analisis AI sedang offline, mohon tinjau data manual."
    };
  }
};
