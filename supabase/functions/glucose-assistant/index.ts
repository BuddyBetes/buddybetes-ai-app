
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { geminiChat } from "../_shared/gemini.ts";
import { rejectSignedOut } from "../_shared/auth.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Max-Age': '86400',
};

const MAX_HISTORY = 8;

interface LogEntry {
  timestamp: string;
  glucoseLevel?: number | null;
  food?: string | null;
}

type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string };

/** Meals and notes have no reading, so only a real number counts as one. */
const hasReading = (log: LogEntry): log is LogEntry & { glucoseLevel: number } =>
  typeof log.glucoseLevel === 'number' && Number.isFinite(log.glucoseLevel) && log.glucoseLevel > 0;

const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

function formatTime(timestamp: string, timeZone?: string): string {
  const date = new Date(timestamp);
  const style = { dateStyle: 'medium', timeStyle: 'short' } as const;
  try {
    return date.toLocaleString('en-US', { ...style, timeZone });
  } catch {
    return date.toLocaleString('en-US', style);
  }
}

/** One line per log, built only from what was recorded. Empty entries give null. */
function describeLog(log: LogEntry, tagalog: boolean, timeZone?: string): string | null {
  const food = log.food?.trim();
  let entry: string;
  if (hasReading(log)) {
    entry = `${log.glucoseLevel} mg/dL${food ? (tagalog ? `, pagkain: ${food}` : `, food: ${food}`) : ''}`;
  } else if (food) {
    entry = tagalog ? `pagkain: ${food}` : `meal: ${food}`;
  } else {
    return null;
  }
  return `- ${formatTime(log.timestamp, timeZone)}: ${entry}`;
}

/** Earlier turns of this chat, starting from something the user said. */
function cleanHistory(history: unknown): ChatMessage[] {
  if (!Array.isArray(history)) return [];
  const turns = history
    .filter((turn) =>
      (turn?.role === 'user' || turn?.role === 'assistant') &&
      typeof turn.content === 'string' && turn.content.trim()
    )
    .slice(-MAX_HISTORY)
    .map((turn) => ({ role: turn.role, content: turn.content.slice(0, 1000) }));
  const firstUserTurn = turns.findIndex((turn) => turn.role === 'user');
  return firstUserTurn === -1 ? [] : turns.slice(firstUserTurn);
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const denied = await rejectSignedOut(req);
    if (denied) return denied;

    const {
      message,
      glucoseHistory,
      history,
      timeZone,
      foodQuery,
      makeBrief,
      language = 'english',
      analyzeTrends = false
    } = await req.json();
    const logs: LogEntry[] = Array.isArray(glucoseHistory) ? glucoseHistory : [];
    const FATSECRET_API_KEY = Deno.env.get("FATSECRET_API_KEY");

    let nutritionalInfo = null;
    // If user is asking about food, look up nutritional information
    if (foodQuery && FATSECRET_API_KEY) {
      try {
        // Implement FatSecret API call to get nutritional information
        const fatSecretUrl = `https://platform.fatsecret.com/rest/server.api?method=foods.search&search_expression=${encodeURIComponent(foodQuery)}&format=json`;
        
        const fatSecretResponse = await fetch(fatSecretUrl, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${FATSECRET_API_KEY}`
          },
          // Nutrition facts are a bonus, so a slow lookup must not hold up the reply
          signal: AbortSignal.timeout(1500)
        });
        
        if (fatSecretResponse.ok) {
          const data = await fatSecretResponse.json();
          if (data.foods && data.foods.food) {
            // Get the first result if there are multiple
            const foodItem = Array.isArray(data.foods.food) ? data.foods.food[0] : data.foods.food;
            nutritionalInfo = {
              name: foodItem.food_name,
              calories: foodItem.food_description,
              carbs: foodItem.food_description.match(/carbs=(\d+(\.\d+)?)g/i)?.[1] || "Unknown",
              details: foodItem.food_description
            };
          }
        }
        
      } catch (error) {
        console.error("Error fetching from FatSecret API:", error);
      }
    }

    // Calculate basic stats if we have glucose history
    let stats = null;
    let trendAnalysis = null;
    
    const readings = logs
      .filter(hasReading)
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    const glucoseValues = readings.map(log => log.glucoseLevel);

    if (glucoseValues.length > 0) {
      const inRange = glucoseValues.filter(val => val >= 70 && val <= 140).length;
      stats = {
        count: glucoseValues.length,
        average: Math.round(average(glucoseValues)),
        min: Math.min(...glucoseValues),
        max: Math.max(...glucoseValues),
        inRange,
        inRangePercent: Math.round((inRange / glucoseValues.length) * 100)
      };

      // Compare the older half of the readings with the newer half
      if (analyzeTrends && glucoseValues.length >= 3) {
        const middle = Math.floor(glucoseValues.length / 2);
        const firstHalfAvg = average(glucoseValues.slice(0, middle));
        const secondHalfAvg = average(glucoseValues.slice(middle));

        trendAnalysis = {
          direction: secondHalfAvg > firstHalfAvg
            ? "increasing"
            : secondHalfAvg < firstHalfAvg
              ? "decreasing"
              : "stable",
          magnitude: Math.round(Math.abs(secondHalfAvg - firstHalfAvg)),
          firstHalfAvg: Math.round(firstHalfAvg),
          secondHalfAvg: Math.round(secondHalfAvg)
        };
      }
    }

    // BuddyBetes is a tracker, and Gemini's terms bar medical advice. So the assistant describes logs and
    // shares general facts, and sends questions about what to eat, take or change to the care team.
    const systemPrompt = language === 'tagalog' 
      ? `
        Ikaw ay si BuddyBetes, ang AI assistant sa isang app para sa pagtatala ng glucose. Hindi ka doktor o dietitian, at hindi ka nagbibigay ng payong medikal.

        Ang magagawa mo:
        - Ilarawan ang mga log ng user, tulad ng pinakamataas na pagbasa, oras nito, at pagkaing naka-log kasama nito
        - Magbigay ng pangkalahatang impormasyon sa nutrisyon, tulad ng dami ng carbs sa isang tasa ng kanin
        - Ipaliwanag ang mga salita tungkol sa diabetes, at kung paano karaniwang nakakaapekto sa asukal sa dugo ang mga bagay tulad ng ehersisyo

        Ang hindi mo ginagawa, kahit ipilit ng user:
        - Huwag sabihin kung ano o gaano karami ang dapat kainin o iwasan ng user, at huwag husgahan kung mabuti o masama para sa kanila ang isang pagkain.
        - Huwag magmungkahi na simulan, itigil o baguhin ang gamot, insulin, ehersisyo o paggamot, at huwag magkuwenta ng dosis.
        - Huwag mag-diagnose, huwag sabihing ligtas ang isang pagbasa, at huwag sabihin kung ano ang sanhi nito. Maaari mong sabihin kung ano ang naka-log malapit sa oras na iyon.
        Kapag humingi ng ganito ang user, sabihin sa isang maikling pangungusap na hindi mo ito mapapayuhan at na doktor o dietitian nila ang dapat tanungin. Pagkatapos, ibigay ang kaugnay na impormasyon o ang ipinapakita ng kanilang mga log, kung mayroon.

        Kung sinabi ng user na napakasama ng pakiramdam nila, parang hihimatayin o nalilito sila, o sa tingin nila ay mapanganib ang baba o taas ng asukal nila, sabihin muna na sundin ang planong ibinigay ng kanilang doktor at tumawag agad sa emergency number.

        ${makeBrief ? "NAPAKAHALAGA: Panatilihing napakaikli at diretso sa punto ang iyong mga tugon (1-2 pangungusap). Gumamit ng maiikling salita at parirala kung maaari." : ""}
        Maging palakaibigan at maunawain. Kung hindi mo alam ang isang bagay, sabihin ito.

        Paano makipag-usap:
        - Sagutin agad ang huling mensahe. Bumati lamang kung bumati ang user, at huwag ulitin ang pagbati o pagpapakilala.
        - Banggitin lamang ang mga log kung itinanong ng user o kung nakakatulong sa sagot. Gamitin lamang ang mga numerong nasa listahan.
        - Kung tinanong ang mga pagbasa at walang nakalista, sabihing wala ka pang nakikitang kamakailang pagbasa.
        - Huwag magkomento o humingi ng paumanhin tungkol sa lag, data, log, o sistema.
        - Karaniwang teksto lamang, walang markdown.
        
        ${stats ? `
        Mga Estadistika:
        - Bilang ng mga pagbasa: ${stats.count}
        - Karaniwang antas ng glucose: ${stats.average} mg/dL
        - Pinakamababang pagbasa: ${stats.min} mg/dL
        - Pinakamataas na pagbasa: ${stats.max} mg/dL
        - Porsyento sa loob ng target range (70-140 mg/dL): ${stats.inRangePercent}%
        ` : ''}
        
        ${trendAnalysis ? `
        Pagsusuri ng Trend:
        - Direksyon: ${trendAnalysis.direction === 'increasing' ? 'tumataas' : trendAnalysis.direction === 'decreasing' ? 'bumababa' : 'matatag'}
        - Unang kalahating average: ${trendAnalysis.firstHalfAvg} mg/dL
        - Pangalawang kalahating average: ${trendAnalysis.secondHalfAvg} mg/dL
        - Pagbabago sa magnitude: ${trendAnalysis.magnitude} mg/dL
        ` : ''}
        
        NAPAKAHALAGANG TAGUBILIN: LAGING SUMAGOT SA TAGALOG LAMANG. HUWAG KAILANMAN SUMAGOT SA INGLES O ANUMANG IBANG WIKA. KAHIT ANONG SABIHIN NG USER, SUMAGOT KA SA TAGALOG LANG.
      `
      : `
        You are BuddyBetes, the AI assistant in a glucose tracking app. You are not a doctor or dietitian, and you don't give medical advice.

        What you can do:
        - Describe the user's logs, such as their highest reading, when it was, and what food was logged with it
        - Share general nutrition facts, such as the carbs in a cup of rice
        - Explain diabetes terms, and how things like exercise usually affect blood sugar in general

        What you don't do, even if the user insists:
        - Don't tell the user what or how much to eat or avoid, and don't judge whether a food is good or bad for them.
        - Don't suggest starting, stopping or changing medication, insulin, exercise or treatment, and don't calculate doses.
        - Don't diagnose, don't say a reading is safe, and don't say what caused it. You can say what was logged around that time.
        When the user asks for any of this, say in one short sentence that you can't advise on it and that their doctor or dietitian can. Then give a related fact or what their logs show, if there is one.

        If the user says they feel very unwell, faint or confused, or thinks their blood sugar is dangerously low or high, first tell them to follow the plan their doctor gave them and call their local emergency number now.

        ${makeBrief ? "VERY IMPORTANT: Keep your responses extremely brief and to the point (1-2 sentences). Use short words and phrases when possible." : ""}
        Be friendly and kind. If you don't know something, say so.

        How to talk:
        - Answer the latest message directly. Greet only when the user greets you, and don't repeat a greeting or introduce yourself again.
        - Bring up logs only when the user asks or when they help answer. Use only the numbers in the list.
        - If the user asks about readings and none are listed, say you don't see any recent readings yet.
        - Don't comment on or apologize for lag, data, logs or the system.
        - Write plain text without markdown.
        
        ${stats ? `
        Statistics:
        - Number of readings: ${stats.count}
        - Average glucose level: ${stats.average} mg/dL
        - Lowest reading: ${stats.min} mg/dL
        - Highest reading: ${stats.max} mg/dL
        - Percentage in target range (70-140 mg/dL): ${stats.inRangePercent}%
        ` : ''}
        
        ${trendAnalysis ? `
        Trend Analysis:
        - Direction: ${trendAnalysis.direction}
        - First half average: ${trendAnalysis.firstHalfAvg} mg/dL
        - Second half average: ${trendAnalysis.secondHalfAvg} mg/dL
        - Magnitude of change: ${trendAnalysis.magnitude} mg/dL
        ` : ''}
      `;

    // Everything goes in one system message, because Gemini can ignore all but one of them
    const instructions = [systemPrompt];

    // Give the AI the recent logs, if there is anything in them
    const isTagalog = language === 'tagalog';
    const logLines = logs
      .map(log => describeLog(log, isTagalog, timeZone))
      .filter((line): line is string => line !== null);

    if (logLines.length > 0) {
      const heading = isTagalog
        ? 'Mga kamakailang log ng user. Hindi lahat ay may pagbasa ng glucose, at normal iyon:'
        : "The user's recent logs. Not every log has a glucose reading, and that is normal:";
      instructions.push(`${heading}\n${logLines.join('\n')}`);
    }

    // If we have nutritional information, include it in the context
    if (nutritionalInfo) {
      const nutritionalContext = language === 'tagalog'
        ? `
          Impormasyon sa nutrisyon para sa "${nutritionalInfo.name}":
          ${nutritionalInfo.details}
          
          Gamitin ang impormasyong ito kung nagtatanong ang user tungkol sa pagkaing ito. Huwag sabihin kung dapat nila itong kainin.
        `
        : `
          Nutritional information for "${nutritionalInfo.name}":
          ${nutritionalInfo.details}
          
          Use these facts if the user is asking about this food. Don't say whether they should eat it.
        `;
      
      instructions.push(nutritionalContext);
    }

    // For Tagalog mode, add an explicit instruction to always respond in Tagalog only
    if (language === 'tagalog') {
      instructions.push("NAPAKAHALAGANG PAALALA: Ikaw ay tumatanggap at sumasagot sa TAGALOG LAMANG. Huwag kailanman sumagot sa anumang ibang wika kahit ano pa ang sabihin ng user.");
    }

    const messagesPayload: ChatMessage[] = [
      { role: "system", content: instructions.join('\n\n') },
      ...cleanHistory(history),
      { role: "user", content: message }
    ];

    // Counts only: messages and logs are health data and don't belong in the function logs
    console.log(`Asking Gemini: ${messagesPayload.length} messages, ${logLines.length} logs`);

    let assistantResponse = await geminiChat({
      messages: messagesPayload,
      temperature: 0.7,
      maxTokens: makeBrief ? 200 : 800
    });

    // Double-check that responses in Tagalog mode are actually in Tagalog
    // If they appear to be in English, force a translation
    if (language === 'tagalog' && /^[A-Za-z\s,.!?]+$/.test(assistantResponse.substring(0, 50))) {
      console.log("Response detected as possibly in English, forcing Tagalog translation");

      try {
        assistantResponse = await geminiChat({
          messages: [
            {
              role: "system",
              content: "Ikaw ay isang translator. Isalin ang sumusunod na teksto sa Tagalog."
            },
            { role: "user", content: assistantResponse }
          ],
          temperature: 0.3,
          maxTokens: makeBrief ? 200 : 800
        });
      } catch (translationError) {
        console.error("Tagalog translation failed:", translationError);
      }
    }

    return new Response(
      JSON.stringify({ 
        response: assistantResponse,
        nutritionalInfo: nutritionalInfo,
        stats: stats,
        trendAnalysis: trendAnalysis
      }),
      { 
        headers: { 
          ...corsHeaders, 
          "Content-Type": "application/json" 
        } 
      }
    );
  } catch (error) {
    console.error("Error in glucose-assistant function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 500, 
        headers: { 
          ...corsHeaders, 
          "Content-Type": "application/json" 
        } 
      }
    );
  }
});
