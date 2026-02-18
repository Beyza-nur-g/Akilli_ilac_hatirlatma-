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

export enum Relation {
  SELF = 'self',
  SPOUSE = 'spouse',
  MOTHER = 'mother',
  FATHER = 'father',
  SON = 'son',
  DAUGHTER = 'daughter',
  BROTHER = 'brother',
  SISTER = 'sister',
  OTHER = 'other'
}

export enum MedicationShape {
  CAPSULE = 'capsule',
  TABLET = 'tablet',
  SYRUP = 'syrup',
  INJECTION = 'injection',
  CREAM = 'cream',
  DROPS = 'drops'
}

export enum MealRule {
  NONE = 'none',
  HUNGRY = 'hungry',
  FULL_BEFORE_60 = 'full_before_60'
}

export enum RiskLevel {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high'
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
  emergency_contact?: string;
  created_at: string;
  updated_at: string;
}

export interface FamilyMember {
  id: string;
  owner_user_id: string;
  name: string;
  relation: Relation;
  birth_date?: string;
  note?: string;
  created_at: string;
}

export interface MedicationAppearance {
  shape: MedicationShape;
  color: string;
}

export interface Medication {
  id: string;
  uid: string;
  member_id?: string;
  name: string;
  active_ingredient?: string;
  dosage_text?: string;
  usage_note?: string;
  barcode?: string;
  appearance: MedicationAppearance;
  created_at: string;
  updated_at: string;
}

export interface FamilyNotify {
  enabled: boolean;
  member_ids: string[];
}

export interface Reminder {
  id: string;
  uid: string;
  member_id?: string;
  medication_id: string;
  start_date: string;
  end_date?: string;
  times: string[];
  frequency: Frequency;
  weekly_days?: Weekday[];
  enabled: boolean;
  timezone: string;
  notify_before_minutes: number;
  meal_rule: MealRule;
  family_notify: FamilyNotify;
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

export interface ChatMessage {
  id: string;
  owner_user_id: string;
  member_id?: string;
  role: 'user' | 'assistant';
  text: string;
  risk_level?: RiskLevel;
  safety_note?: string;
  created_at: string;
}

export interface OCRAnalysis {
  detected_medicine_name: string;
  usage_area: string;
  warnings: string[];
  confidence: string;
  raw_analysis: string;
}
