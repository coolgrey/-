import React, { useState, useEffect } from 'react';
import { symptomService, patientService } from '../services/api';
import { Symptom, NurseMessage } from '../types';

export function PatientDashboard() {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const [symptomText, setSymptomText] = useState('');
  const [symptoms, setSymptoms] = useState<Symptom[]>([]);
  const [messages, setMessages] = useState<NurseMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'input' | 'history' | 'messages'>('input');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const symptomsData = await symptomService.getMySymptoms();
      const messagesData = await patientService.getMessages();
      setSymptoms(symptomsData);
      setMessages(messagesData);
    } catch (error) {
      console.error('데이터 로드 실패:', error);
    }
  };

  const handleSubmitSymptom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!symptomText.trim()) return;

    setLoading(true);
    try {
      await symptomService.submitSymptom(symptomText);
      setSymptomText('');
      await loadData();
    } catch (error) {
      console.error('증상 등록 실패:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmMessage = async (messageId: number) => {
    try {
      await patientService.confirmMessage(messageId);
      await loadData();
    } catch (error) {
      console.error('메시지 확인 실패:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-200 via-pink-100 to-red-100 p-6">
      {/* 헤더 */}
      <div className="max-w-4xl mx-auto mb-8">
        <div className="bg-white rounded-3xl shadow-lg p-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">안녕하세요, {user.name}님</h1>
            <p className="text-gray-600 mt-1">증상을 입력하고 의료진의 안내를 받으세요</p>
          </div>
          <div className="text-5xl">👤</div>
        </div>
      </div>

      {/* 탭 */}
      <div className="max-w-4xl mx-auto mb-6 flex gap-3">
        {[
          { id: 'input', label: '📝 증상 입력', icon: '✍️' },
          { id: 'history', label: '📋 증상 기록', icon: '📊' },
          { id: 'messages', label: '💬 의료진 안내', icon: '📨' }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 py-3 px-4 rounded-xl font-semibold transition ${
              activeTab === tab.id
                ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white shadow-lg'
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      <div className="max-w-4xl mx-auto">
        {/* 증상 입력 */}
        {activeTab === 'input' && (
          <div className="bg-white rounded-3xl shadow-lg p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">증상을 입력해주세요</h2>
            <form onSubmit={handleSubmitSymptom} className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-3">
                  오늘 경험한 증상
                </label>
                <textarea
                  value={symptomText}
                  onChange={(e) => setSymptomText(e.target.value)}
                  placeholder="예: 속이 쓰리고 설사도 하루 5번 넘게 해요..."
                  className="w-full px-5 py-4 border-2 border-gray-300 rounded-2xl focus:outline-none focus:border-blue-500 resize-none"
                  rows={5}
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-green-500 to-teal-500 text-white font-bold py-3 rounded-xl hover:shadow-lg transform hover:scale-105 transition disabled:opacity-50"
              >
                {loading ? '등록 중...' : '✓ 증상 등록'}
              </button>
            </form>
          </div>
        )}

        {/* 증상 기록 */}
        {activeTab === 'history' && (
          <div className="space-y-4">
            {symptoms.length === 0 ? (
              <div className="bg-white rounded-3xl shadow-lg p-8 text-center">
                <p className="text-gray-500 text-lg">등록된 증상 기록이 없습니다</p>
              </div>
            ) : (
              symptoms.map((symptom) => (
                <div key={symptom.id} className="bg-white rounded-3xl shadow-lg p-6">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <p className="font-semibold text-gray-900">{symptom.originalText}</p>
                      <p className="text-sm text-gray-500 mt-1">
                        {new Date(symptom.created_at).toLocaleDateString('ko-KR')}
                      </p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                      symptom.severity === 'mild' ? 'bg-green-100 text-green-700' :
                      symptom.severity === 'moderate' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-red-100 text-red-700'
                    }`}>
                      {symptom.severity === 'mild' ? '경도' :
                       symptom.severity === 'moderate' ? '중등도' : '중증'}
                    </span>
                  </div>

                  <div className="bg-gray-50 rounded-xl p-4">
                    <p className="text-sm font-semibold text-gray-700 mb-2">📊 분석 결과</p>
                    <p className="text-sm text-gray-600">증상: {symptom.structuredData.symptoms.join(', ')}</p>
                    <p className="text-sm text-gray-600">심각도: {symptom.structuredData.severity}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* 의료진 안내 */}
        {activeTab === 'messages' && (
          <div className="space-y-4">
            {messages.length === 0 ? (
              <div className="bg-white rounded-3xl shadow-lg p-8 text-center">
                <p className="text-gray-500 text-lg">아직 의료진 안내 메시지가 없습니다</p>
              </div>
            ) : (
              messages.map((message) => (
                <div key={message.id} className="bg-white rounded-3xl shadow-lg p-6">
                  <div className="mb-4">
                    <p className="text-sm font-semibold text-blue-600">👩‍⚕️ {message.status === 'approved' ? '승인됨' : '대기 중'}</p>
                    <p className="text-gray-500 text-xs mt-1">
                      {new Date(message.created_at).toLocaleDateString('ko-KR')}
                    </p>
                  </div>

                  <div className="bg-blue-50 rounded-2xl p-5 mb-4 border-l-4 border-blue-500">
                    <p className="text-gray-900">{message.message}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="bg-green-50 p-3 rounded-xl">
                      <p className="font-semibold text-green-700">권장 사항</p>
                      <p className="text-green-600 text-xs mt-1">{message.guidelines || '상세 정보'}</p>
                    </div>
                    <div className="bg-purple-50 p-3 rounded-xl">
                      <p className="font-semibold text-purple-700">상태</p>
                      <p className="text-purple-600 text-xs mt-1">{message.status}</p>
                    </div>
                  </div>

                  {message.status === 'approved' && (
                    <button
                      onClick={() => handleConfirmMessage(message.id)}
                      className="w-full mt-4 bg-gradient-to-r from-green-500 to-emerald-500 text-white font-bold py-2 rounded-xl hover:shadow-lg transition"
                    >
                      ✓ 확인했습니다
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
