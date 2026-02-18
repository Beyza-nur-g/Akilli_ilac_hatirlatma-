export enum Gender {
  MALE = 'male',
  FEMALE = 'female',
  OTHER = 'other'
}

export enum Frequency {
  DAILY = 'daily',
  WEEKLY = 'weekly',
  AS_NEEDED = 'as_needed'
}

export enum Weekday {
  MONDAY = 'monday',
  TUESDAY = 'tuesday',
  WEDNESDAY = 'wednesday',
  THURSDAY = 'thursday',
  FRIDAY = 'friday',
  SATURDAY = 'saturday',
  SUNDAY = 'sunday'
}

export enum LogAction {
  TAKEN = 'taken',
  SKIPPED = 'skipped',
  SNOOZED = 'snoozed',
  MISSED = 'missed'
}

export interface Patient {
  uid: string;
  full_name: string;
  email: string;
  birth_date: string;
  gender: Gender;
  pregnancy_status: boolean;
  chronic_diseases: string[];
  allergies: string[];
  created_at: string;
  updated_at: string;
}

export interface Medication {
  id: string;
  uid: string;
  name: string;
  active_ingredient?: string;
  dosage_text?: string;
  usage_note?: string;
  barcode?: string;
  created_at: string;
  updated_at: string;
}

export interface Reminder {
  id: string;
  uid: string;
  medication_id: string;
  start_date: string;
  end_date?: string;
  times: string[];
  frequency: Frequency;
  weekly_days?: Weekday[];
  enabled: boolean;
  timezone: string;
  created_at: string;
  updated_at: string;
}

export interface ReminderLog {
  id: string;
  uid: string;
  reminder_id: string;
  medication_id: string;
  scheduled_at: string;
  action: LogAction;
  action_at: string;
  snooze_minutes?: number;
  created_at: string;
}
