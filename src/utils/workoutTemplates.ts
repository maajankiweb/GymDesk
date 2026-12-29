import type { WorkoutSchedule } from '../types';

export const DEFAULT_WORKOUT_TEMPLATES: Array<{
  name: string;
  description: string;
  schedule: WorkoutSchedule;
}> = [
  {
    name: 'Beginner',
    description: 'Ideal for first-time gym members building form, mobility, and foundational strength over 6 days.',
    schedule: {
      Monday: 'Full Body A: Goblet Squats 3x12, Push-Ups 3x10, Lat Pulldown 3x12, Plank 3x30s',
      Tuesday: 'Cardio & Core: 25 min Brisk Walk/Cycling, Crunches 3x15, Leg Raises 3x12, Stretching',
      Wednesday: 'Upper Body: Dumbbell Bench Press 3x10, Seated Row 3x12, Shoulder Press 3x10, Bicep Curls 2x12',
      Thursday: 'Lower Body: Leg Press 3x12, Romanian Deadlift 3x10, Lunges 2x10 each, Calf Raises 3x15',
      Friday: 'Full Body B: Dumbbell Squats 3x12, Incline Push-Ups 3x12, Cable Row 3x12, Side Plank 2x25s',
      Saturday: 'Light Cardio & Mobility: 20 min Treadmill Incline Walk, Foam Rolling, Hip & Shoulder Mobility',
    },
  },
  {
    name: 'Fat Loss',
    description: 'High-output metabolic resistance training paired with structured cardio to burn fat while keeping muscle.',
    schedule: {
      Monday: 'Push + HIIT: Incline DB Press 4x12, OHP 3x12, Tricep Dips 3x15, 12 min Treadmill Intervals',
      Tuesday: 'Lower Body Burn: Barbell Squats 4x12, Walking Lunges 3x16, Leg Curl 3x15, Mountain Climbers 3x40s',
      Wednesday: 'Pull + Core: Assisted Pull-Ups 4x10, Bent-Over Row 4x12, Face Pulls 3x15, Russian Twists 3x20',
      Thursday: 'MetCon Circuit: Kettlebell Swings, Burpees, Box Jumps, Battle Ropes (4 rounds, 45s on / 20s off)',
      Friday: 'Upper Supersets: Chest Fly + Push-Ups 3x15, Lat Pulldown + Curl 3x12, 15 min Stairmaster',
      Saturday: 'Active Conditioning: 35 min Steady-State Cardio + Core Finisher (Plank 3x60s, Dead Bugs 3x16)',
    },
  },
  {
    name: 'Muscle Gain',
    description: 'Classic 6-day Push / Pull / Legs hypertrophy split designed for progressive overload and size.',
    schedule: {
      Monday: 'Push (Chest/Shoulders/Tri): Bench Press 4x8, Incline DB 4x10, Lateral Raise 4x15, Rope Pushdown 3x12',
      Tuesday: 'Pull (Back/Biceps): Deadlift 3x6, Lat Pulldown 4x10, T-Bar Row 4x10, Hammer Curls 3x12',
      Wednesday: 'Legs (Quads/Hams/Calves): Back Squat 4x8, Leg Press 4x12, RDL 4x10, Standing Calf Raise 4x15',
      Thursday: 'Push (Hypertrophy): Overhead Press 4x8, Cable Crossover 4x12, DB Press 3x12, Skull Crushers 3x12',
      Friday: 'Pull (Width/Thickness): Pull-Ups 4x10, Seated Cable Row 4x12, Face Pulls 4x15, Barbell Curls 3x12',
      Saturday: 'Legs & Abs: Front Squat 3x10, Bulgarian Split Squat 3x10, Leg Extension 3x15, Hanging Leg Raise 4x12',
    },
  },
];
