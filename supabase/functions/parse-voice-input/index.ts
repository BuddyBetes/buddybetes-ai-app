
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { geminiChat } from "../_shared/gemini.ts";
import { rejectSignedOut } from "../_shared/auth.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Extra instructions for finding when a reading was taken. Needs the app's local "YYYY-MM-DDTHH:mm". */
const whenInstructions = (localTime: unknown): string => {
  if (typeof localTime !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(localTime)) return "";
  const [today, clock] = localTime.split("T");
  const midnight = Date.parse(`${today}T00:00:00Z`);
  if (Number.isNaN(midnight)) return "";

  // Listing the dates saves the model from doing calendar math
  const recentDays = Array.from({ length: 8 }, (_, daysAgo) => {
    const day = new Date(midnight - daysAgo * 86400000);
    const label = daysAgo === 0 ? "today, " : daysAgo === 1 ? "yesterday, " : "";
    return `${label}${DAY_NAMES[day.getUTCDay()]} = ${day.toISOString().slice(0, 10)}`;
  }).join("; ");

  return `
      Also add a "when" key: the time the user says the reading was taken. If there is no reading, use the time they ate.
      It is now ${clock} for the user. Dates: ${recentDays}.
      "when" is null if they give no time, or say "now" or "just now". Otherwise it is:
      { "minutesAgo": number or null, "date": "YYYY-MM-DD" or null, "clock": "HH:mm" (24-hour) or null, "approximate": boolean }

      Rules for "when":
      - "20 minutes ago", "2 hours ago": set only minutesAgo.
      - A clock time without a day ("at 8am"): set only clock. If AM or PM isn't said, pick the most recent one that has already passed.
      - A day with a clock time ("yesterday at 7pm"): set date and clock.
      - A part of the day without a clock time: set date and clock, with approximate true. Use 08:00 for morning, 12:00 for noon, 15:00 for afternoon, 19:00 for evening, 21:00 for night.
      - A day alone ("yesterday"): set only date, with approximate true.
      - "Last night" is yesterday's date, but a time from midnight to 4am "last night" is today's date.
      - Messages can be in Tagalog: "kaninang umaga" = this morning, "kagabi" = last night, "kahapon" = yesterday, "alas otso ng gabi" = 20:00.
      - Meals ("before breakfast", "two hours after lunch") are not times. Ignore times of other things, such as medicine or appointments.
      - Don't repeat the time in "notes".

      Examples for "when":
      "log 120 at 8am" → {"minutesAgo": null, "date": null, "clock": "08:00", "approximate": false}
      "my sugar was 150 last night" → {"minutesAgo": null, "date": "${new Date(midnight - 86400000).toISOString().slice(0, 10)}", "clock": "21:00", "approximate": true}
      "110 half an hour ago" → {"minutesAgo": 30, "date": null, "clock": null, "approximate": false}
      "log 120" → null
    `;
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const denied = await rejectSignedOut(req);
    if (denied) return denied;

    const { message, localTime } = await req.json();

    if (!message || typeof message !== 'string') {
      throw new Error("No valid message provided");
    }

    // System prompt to instruct the model on parsing
    const systemPrompt = `
      You are a specialized parser for a diabetes management app. 
      Your task is to accurately extract glucose readings and food information from user voice inputs.
      
      Extract the following information (if present):
      1. Glucose Level (a number typically between 40 and 500, often followed by 'mg/dL')
      2. Food information (what the user ate)
      3. Meal context (before meal, after meal, or fasting)
      4. Notes or additional information
      
      Return ONLY a JSON object with these keys:
      {
        "isGlucoseLog": boolean, // true if this appears to be a glucose log intent
        "isFoodLog": boolean, // true if this appears to be a food log intent
        "glucoseLevel": number or null,
        "food": string or null,
        "mealContext": "before"|"after"|"fasting" or null,
        "notes": string or null
      }
      
      Examples:
      "My glucose is 120 after eating pizza" → {"isGlucoseLog": true, "isFoodLog": true, "glucoseLevel": 120, "food": "pizza", "mealContext": "after", "notes": null}
      "Log 95 before breakfast" → {"isGlucoseLog": true, "isFoodLog": false, "glucoseLevel": 95, "food": "breakfast", "mealContext": "before", "notes": null}
      "I ate a chicken sandwich for lunch" → {"isGlucoseLog": false, "isFoodLog": true, "glucoseLevel": null, "food": "chicken sandwich", "notes": "for lunch", "mealContext": null}
      "My fasting level is 85" → {"isGlucoseLog": true, "isFoodLog": false, "glucoseLevel": 85, "food": null, "mealContext": "fasting", "notes": null}
    ${whenInstructions(localTime)}`;

    console.log("Sending request to Gemini for parsing:", message);

    let parsedResult: any = await geminiChat({
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message }
      ],
      temperature: 0.1,
      maxTokens: 300,
      jsonMode: true
    });
    
    
    console.log("Raw parsed result:", parsedResult);
    
    // Attempt to extract JSON from the response if it's not already valid JSON
    try {
      if (typeof parsedResult === 'string') {
        // Try to extract JSON if wrapped in other text
        const jsonMatch = parsedResult.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          parsedResult = JSON.parse(jsonMatch[0]);
        } else {
          parsedResult = JSON.parse(parsedResult);
        }
      }
    } catch (e) {
      console.error("Error parsing JSON from OpenAI response:", e);
      // Return a default structure if parsing fails
      parsedResult = {
        isGlucoseLog: false,
        isFoodLog: false,
        glucoseLevel: null,
        food: null,
        mealContext: null,
        notes: null,
        error: "Failed to parse response"
      };
    }

    return new Response(
      JSON.stringify(parsedResult),
      { 
        headers: { 
          ...corsHeaders, 
          "Content-Type": "application/json" 
        } 
      }
    );
  } catch (error) {
    console.error("Error in parse-voice-input function:", error);
    return new Response(
      JSON.stringify({ 
        error: error.message,
        isGlucoseLog: false,
        isFoodLog: false,
        glucoseLevel: null,
        food: null,
        mealContext: null,
        notes: null
      }),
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
