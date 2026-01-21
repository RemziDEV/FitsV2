// Context awareness for outfit recommendations

export interface WeatherContext {
  temp: number; // Celsius
  condition: 'sunny' | 'cloudy' | 'rainy' | 'snowy' | 'windy';
  humidity?: number;
}

export interface TimeContext {
  hour: number; // 0-23
  dayOfWeek: number; // 0-6 (Sunday = 0)
  isWeekend: boolean;
}

export interface OccasionContext {
  type: 'casual' | 'work' | 'formal' | 'sport' | 'date' | 'party' | 'other';
  location?: string;
}

export function getTimeOfDay(hour: number): 'morning' | 'afternoon' | 'evening' | 'night' {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 22) return 'evening';
  return 'night';
}

export function getCurrentTimeContext(): TimeContext {
  const now = new Date();
  return {
    hour: now.getHours(),
    dayOfWeek: now.getDay(),
    isWeekend: now.getDay() === 0 || now.getDay() === 6,
  };
}

// Simple weather API placeholder (would need real API)
export async function getWeatherContext(location?: string): Promise<WeatherContext | null> {
  // Placeholder - in real app, would call weather API
  // For now, return a default
  return {
    temp: 20,
    condition: 'sunny',
    humidity: 60,
  };
}
