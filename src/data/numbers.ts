/*
 * "இந்த வாரம் எண்களில்" on the homepage: one figure per card, each taken
 * from (and linking to) an article. Update alongside the articles.
 */
export interface WeekNumber {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  label: string;
  articleSlug: string;
}

export const weekNumbers: WeekNumber[] = [
  {
    value: 6,
    label: "புதிய தமிழ்ப் படங்களுக்கு முதல் வாரத்தில் இனி நாளொன்றுக்கு அனுமதிக்கப்படும் காட்சிகள் (முன்பு 5)",
    articleSlug: "tamil-films-six-shows-a-day-first-week",
  },
  {
    value: 3,
    suffix: "%",
    label: "அக்டோபரில் தமிழ்நாட்டின் ஜிஎஸ்டி வளர்ச்சி என்று திமுக முன்வைத்த எண் (ஆந்திரம்: 24%)",
    articleSlug: "stalin-reverse-gear-gst-growth-row",
  },
  {
    value: 1110,
    prefix: "₹",
    suffix: " கோடி",
    label: "பெருந்துறை விழாவில் மகளிர் சுயஉதவிக் குழுக்களுக்கு வழங்கப்பட்ட வங்கிக் கடன்",
    articleSlug: "perundurai-shg-bank-loans-rs-1110-crore",
  },
  {
    value: 69,
    suffix: "%",
    label: "சமூகநீதிக் கணக்கெடுப்பு மூலம் சட்ட அடித்தளத்தை வலுப்படுத்த அரசு விரும்பும் இடஒதுக்கீடு",
    articleSlug: "social-justice-survey-commission-69-percent-reservation",
  },
];
