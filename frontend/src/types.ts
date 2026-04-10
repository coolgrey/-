// 사용자 타입
export interface User {
  id: number;
  email: string;
  name: string;
  role: 'patient' | 'nurse' | 'doctor';
  specialty?: string;
}

export interface AuthState {
  token: string | null;
  user: User | null;
  isAuthenticated: boolean;
}

// 증상 타입
export interface Symptom {
  id: number;
  patientId: number;
  originalText: string;
  structuredData: StructuredSymptom;
  severity: 'mild' | 'moderate' | 'severe';
  duration: number;
  created_at: string;
}

export interface StructuredSymptom {
  symptoms: string[];
  severity: string;
  duration: number;
  evaluationLevel: string;
}

// 간호사 메시지
export interface NurseMessage {
  id: number;
  symptomId: number;
  nurseId: number;
  message: string;
  guidelines: string;
  status: 'draft' | 'pending_doctor' | 'approved' | 'sent';
  created_at: string;
}

// 의사 검토
export interface DoctorReview {
  id: number;
  messageId: number;
  doctorId: number;
  decision: 'approved' | 'rejected';
  notes: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

// API 응답
export interface ApiResponse<T> {
  message?: string;
  error?: string;
  data?: T;
}
