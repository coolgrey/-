import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bcryptjs from 'bcryptjs';
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import path from 'path';

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';

// 미들웨어
app.use(cors());
app.use(express.json());

// 데이터베이스 초기화
let db: any;

async function initializeDatabase() {
  db = await open({
    filename: path.join(__dirname, '../cancer_monitoring.db'),
    driver: sqlite3.Database
  });

  // 사용자 테이블
  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('patient', 'nurse', 'doctor')),
      hospitalId TEXT,
      specialty TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 증상 기록 테이블
  await db.exec(`
    CREATE TABLE IF NOT EXISTS symptoms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      patientId INTEGER NOT NULL,
      originalText TEXT NOT NULL,
      structuredData TEXT NOT NULL,
      severity TEXT,
      symptoms TEXT,
      duration INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(patientId) REFERENCES users(id)
    )
  `);

  // 간호사 안내 메시지 테이블
  await db.exec(`
    CREATE TABLE IF NOT EXISTS nurse_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      symptomId INTEGER NOT NULL,
      nurseId INTEGER NOT NULL,
      message TEXT NOT NULL,
      guidelines TEXT,
      status TEXT CHECK(status IN ('draft', 'pending_doctor', 'approved', 'sent')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(symptomId) REFERENCES symptoms(id),
      FOREIGN KEY(nurseId) REFERENCES users(id)
    )
  `);

  // 의사 검토 테이블
  await db.exec(`
    CREATE TABLE IF NOT EXISTS doctor_reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      messageId INTEGER NOT NULL,
      doctorId INTEGER NOT NULL,
      decision TEXT,
      notes TEXT,
      status TEXT CHECK(status IN ('pending', 'approved', 'rejected')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(messageId) REFERENCES nurse_messages(id),
      FOREIGN KEY(doctorId) REFERENCES users(id)
    )
  `);

  // 환자 응답 테이블
  await db.exec(`
    CREATE TABLE IF NOT EXISTS patient_confirmations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      messageId INTEGER NOT NULL,
      patientId INTEGER NOT NULL,
      confirmed INTEGER DEFAULT 0,
      confirmed_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(messageId) REFERENCES nurse_messages(id),
      FOREIGN KEY(patientId) REFERENCES users(id)
    )
  `);

  console.log('✅ 데이터베이스 초기화 완료');
}

// 타입 정의
interface DecodedToken {
  id: number;
  email: string;
  role: string;
}

interface AuthRequest extends Request {
  user?: DecodedToken;
}

// 인증 미들웨어
function authenticateToken(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: '토큰이 필요합니다' });
  }

  try {
    const user = jwt.verify(token, JWT_SECRET) as DecodedToken;
    req.user = user;
    next();
  } catch (error) {
    return res.status(403).json({ error: '유효하지 않은 토큰입니다' });
  }
}

// ============ API 라우트 ============

// 1. 회원가입
app.post('/api/auth/register', async (req: Request, res: Response) => {
  try {
    const { email, password, name, role, specialty } = req.body;

    if (!email || !password || !name || !role) {
      return res.status(400).json({ error: '필수 필드가 누락되었습니다' });
    }

    const hashedPassword = await bcryptjs.hash(password, 10);

    const result = await db.run(
      'INSERT INTO users (email, password, name, role, specialty) VALUES (?, ?, ?, ?, ?)',
      [email, hashedPassword, name, role, specialty || null]
    );

    const user = await db.get('SELECT id, email, name, role FROM users WHERE id = ?', result.lastID);

    res.status(201).json({
      message: '회원가입 성공',
      user
    });
  } catch (error: any) {
    if (error.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({ error: '이미 존재하는 이메일입니다' });
    }
    res.status(500).json({ error: '회원가입 실패' });
  }
});

// 2. 로그인
app.post('/api/auth/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: '이메일과 비밀번호를 입력하세요' });
    }

    const user = await db.get('SELECT * FROM users WHERE email = ?', email);

    if (!user) {
      return res.status(401).json({ error: '이메일 또는 비밀번호가 틀렸습니다' });
    }

    const isPasswordValid = await bcryptjs.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({ error: '이메일 또는 비밀번호가 틀렸습니다' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      message: '로그인 성공',
      token,
      user: { id: user.id, email: user.email, name: user.name, role: user.role }
    });
  } catch (error) {
    res.status(500).json({ error: '로그인 실패' });
  }
});

// 3. 증상 입력 (환자)
app.post('/api/symptoms', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    if (req.user?.role !== 'patient') {
      return res.status(403).json({ error: '환자만 증상을 입력할 수 있습니다' });
    }

    const { originalText } = req.body;

    if (!originalText) {
      return res.status(400).json({ error: '증상 텍스트를 입력하세요' });
    }

    // AI 구조화 (규칙 기반 시뮬레이션)
    const structured = structurizeSymptoms(originalText);

    const result = await db.run(
      'INSERT INTO symptoms (patientId, originalText, structuredData, severity, symptoms, duration) VALUES (?, ?, ?, ?, ?, ?)',
      [
        req.user.id,
        originalText,
        JSON.stringify(structured),
        structured.severity,
        structured.symptoms.join(','),
        structured.duration
      ]
    );

    res.status(201).json({
      message: '증상이 등록되었습니다',
      symptomId: result.lastID,
      structured
    });
  } catch (error) {
    res.status(500).json({ error: '증상 등록 실패' });
  }
});

// 4. 증상 목록 (환자)
app.get('/api/symptoms/my', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const symptoms = await db.all(
      'SELECT * FROM symptoms WHERE patientId = ? ORDER BY created_at DESC',
      req.user?.id
    );

    res.json(symptoms.map((s: any) => ({
      ...s,
      structuredData: JSON.parse(s.structuredData)
    })));
  } catch (error) {
    res.status(500).json({ error: '증상 조회 실패' });
  }
});

// 5. 간호사 메시지 생성
app.post('/api/nurse-messages', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    if (req.user?.role !== 'nurse') {
      return res.status(403).json({ error: '간호사만 메시지를 작성할 수 있습니다' });
    }

    const { symptomId, message, guidelines } = req.body;

    const result = await db.run(
      'INSERT INTO nurse_messages (symptomId, nurseId, message, guidelines, status) VALUES (?, ?, ?, ?, ?)',
      [symptomId, req.user.id, message, guidelines || '', 'draft']
    );

    res.status(201).json({
      message: '안내 메시지가 작성되었습니다',
      messageId: result.lastID
    });
  } catch (error) {
    res.status(500).json({ error: '메시지 작성 실패' });
  }
});

// 6. 간호사 대시보드 (미검토 증상)
app.get('/api/nurse/pending-symptoms', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    if (req.user?.role !== 'nurse') {
      return res.status(403).json({ error: '간호사만 접근할 수 있습니다' });
    }

    const symptoms = await db.all(`
      SELECT s.*, u.name as patientName
      FROM symptoms s
      JOIN users u ON s.patientId = u.id
      LEFT JOIN nurse_messages nm ON s.id = nm.symptomId
      WHERE nm.id IS NULL
      ORDER BY s.created_at DESC
      LIMIT 10
    `);

    res.json(symptoms.map((s: any) => ({
      ...s,
      structuredData: JSON.parse(s.structuredData)
    })));
  } catch (error) {
    res.status(500).json({ error: '데이터 조회 실패' });
  }
});

// 7. 의사 검토
app.post('/api/doctor-reviews', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    if (req.user?.role !== 'doctor') {
      return res.status(403).json({ error: '의사만 검토할 수 있습니다' });
    }

    const { messageId, decision, notes } = req.body;

    const result = await db.run(
      'INSERT INTO doctor_reviews (messageId, doctorId, decision, notes, status) VALUES (?, ?, ?, ?, ?)',
      [messageId, req.user.id, decision, notes || '', decision === 'approved' ? 'approved' : 'pending']
    );

    // 승인 시 상태 업데이트
    if (decision === 'approved') {
      await db.run('UPDATE nurse_messages SET status = ? WHERE id = ?', ['approved', messageId]);
    }

    res.json({
      message: '검토가 완료되었습니다',
      reviewId: result.lastID
    });
  } catch (error) {
    res.status(500).json({ error: '검토 실패' });
  }
});

// 8. 환자 안내 메시지 조회
app.get('/api/patient/messages', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const messages = await db.all(`
      SELECT nm.*, s.originalText, s.structuredData, u.name as nurseName
      FROM nurse_messages nm
      JOIN symptoms s ON nm.symptomId = s.id
      JOIN users u ON nm.nurseId = u.id
      WHERE s.patientId = ?
      ORDER BY nm.created_at DESC
    `, req.user?.id);

    res.json(messages.map((m: any) => ({
      ...m,
      structuredData: JSON.parse(m.structuredData)
    })));
  } catch (error) {
    res.status(500).json({ error: '메시지 조회 실패' });
  }
});

// 9. 환자 메시지 확인
app.post('/api/patient/confirm-message/:messageId', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { messageId } = req.params;

    await db.run(
      'INSERT OR REPLACE INTO patient_confirmations (messageId, patientId, confirmed, confirmed_at) VALUES (?, ?, ?, ?)',
      [messageId, req.user?.id, 1, new Date().toISOString()]
    );

    res.json({ message: '메시지 확인이 완료되었습니다' });
  } catch (error) {
    res.status(500).json({ error: '확인 실패' });
  }
});

// 10. 요약지 생성 (병원 공유)
app.get('/api/summary/:symptomId', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { symptomId } = req.params;

    const symptom = await db.get('SELECT * FROM symptoms WHERE id = ?', symptomId);
    const message = await db.get('SELECT * FROM nurse_messages WHERE symptomId = ?', symptomId);
    const patient = await db.get('SELECT * FROM users WHERE id = ?', symptom.patientId);

    const summary = {
      patientInfo: {
        name: patient.name,
        id: patient.id,
        registeredAt: patient.created_at
      },
      symptomInfo: {
        ...JSON.parse(symptom.structuredData),
        originalText: symptom.originalText
      },
      nurseGuidance: message?.guidelines || '',
      createdAt: new Date().toISOString()
    };

    res.json(summary);
  } catch (error) {
    res.status(500).json({ error: '요약지 생성 실패' });
  }
});

// ============ 헬퍼 함수 ============

// AI 증상 구조화 (규칙 기반)
function structurizeSymptoms(text: string): any {
  const symptoms: string[] = [];
  const keywords = {
    diarrhea: ['설사', '장염', '소화'],
    nausea: ['속쓰림', '메스꺼움', '속', '불편'],
    fever: ['열', '발열', '고열'],
    fatigue: ['피로', '피곤', '무기력'],
    pain: ['통증', '아픔', '아프'],
  };

  let severity = '경도';
  let duration = 0;

  // 증상 감지
  Object.entries(keywords).forEach(([key, words]) => {
    if (words.some(w => text.includes(w))) {
      symptoms.push(key);
    }
  });

  // 심각도 판단
  if (text.includes('심함') || text.includes('많음') || text.includes('5회')) {
    severity = '중등도';
  }
  if (text.includes('매우') || text.includes('심각')) {
    severity = '중증';
  }

  // 기간 추출
  const durationMatch = text.match(/(\d+)\s*(일|시간)/);
  if (durationMatch) {
    duration = parseInt(durationMatch[1]);
  }

  return {
    symptoms,
    severity,
    duration,
    evaluationLevel: '추가 확인 필요'
  };
}

// 에러 핸들링
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error(err);
  res.status(500).json({ error: '서버 오류가 발생했습니다' });
});

// 서버 시작
async function startServer() {
  try {
    await initializeDatabase();
    app.listen(PORT, () => {
      console.log(`🚀 서버가 포트 ${PORT}에서 실행 중입니다`);
      console.log(`📱 http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('❌ 서버 시작 실패:', error);
    process.exit(1);
  }
}

startServer();

export default app;
