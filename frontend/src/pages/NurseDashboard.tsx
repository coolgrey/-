import React, { useState, useEffect } from 'react';
import { nurseService } from '../services/api';
import { Symptom } from '../types';

export function NurseDashboard() {
  const [pendingSymptoms, setPendingSymptoms] = useState<any[]>([]);
  const [selectedSymptom, setSelectedSymptom] = useState<any | null>(null);
  const [message, setMessage] = useState('');
  const [guidelines, setGuidelines] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadPendingSymptoms();
  }, []);

  const loadPendingSymptoms = async () => {
    try {
      const data = await nurseService.getPendingSymptoms();
      setPendingSymptoms(data);
    } catch (error) {
      console.error('데이터 로드 실패:', error);
    }
  };

  const handleSubmitMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSymptom || !message.trim()) return;

    setLoading(true);
    try {
      await nurseService.createMessage(selectedSymptom.id, message, guidelines);
      setMessage('');
      setGuidelines('');
      setSelectedSymptom(null);
      await loadPendingSymptoms();
    } catch (error) {
      console.error('메시지 작성 실패:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-200 via-cyan-100 to-blue-100 p-6">
      {/* 헤더 */}
      <div className="max-w-6xl mx-auto mb-8">
        <div className="bg-white rounded-3xl shadow-lg p-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">간호사 대시보드</h1>
            <p className="text-gray-600 mt-1">환자의 증상을 검토하고 안내 메시지를 작성하세요</p>
          </div>
          <div className="text-5xl">👩‍⚕️</div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 미검토 증상 목록 */}
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">📋 미검토 증상</h2>
          <div className="space-y-3 max-h-[600px] overflow-y-auto">
            {pendingSymptoms.length === 0 ? (
              <div className="bg-white rounded-2xl p-6 text-center">
                <p className="text-gray-500">검토할 증상이 없습니다</p>
              </div>
            ) : (
              pendingSymptoms.map((symptom) => (
                <button
                  key={symptom.id}
                  onClick={() => setSelectedSymptom(symptom)}
                  className={`w-full text-left p-4 rounded-2xl transition ${
                    selectedSymptom?.id === symptom.id
                      ? 'bg-blue-500 text-white shadow-lg'
                      : 'bg-white hover:bg-gray-50 text-gray-900'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-semibold">{symptom.patientName}</p>
                      <p className="text-sm opacity-75 mt-1 line-clamp-2">{symptom.originalText}</p>
                    </div>
                    <span className="text-xl">👤</span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* 안내 메시지 작성 */}
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">💬 안내 메시지 작성</h2>
          {selectedSymptom ? (
            <div className="bg-white rounded-3xl shadow-lg p-6 space-y-6">
              {/* 증상 정보 */}
              <div className="bg-green-50 rounded-2xl p-4 border-l-4 border-green-500">
                <p className="text-sm font-semibold text-green-900 mb-3">📝 환자 입력</p>
                <p className="text-gray-900">{selectedSymptom.originalText}</p>
              </div>

              {/* 구조화된 정보 */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-blue-50 p-3 rounded-xl">
                  <p className="text-xs font-semibold text-blue-900">증상</p>
                  <p className="text-sm text-blue-700 mt-1">{selectedSymptom.symptoms}</p>
                </div>
                <div className="bg-purple-50 p-3 rounded-xl">
                  <p className="text-xs font-semibold text-purple-900">심각도</p>
                  <p className="text-sm text-purple-700 mt-1">{selectedSymptom.severity}</p>
                </div>
              </div>

              {/* 메시지 작성 */}
              <form onSubmit={handleSubmitMessage} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-2">
                    환자 안내 메시지
                  </label>
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="환자에게 보낼 안내 메시지를 작성하세요..."
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:border-blue-500 resize-none"
                    rows={4}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-2">
                    권장 관리 사항
                  </label>
                  <input
                    type="text"
                    value={guidelines}
                    onChange={(e) => setGuidelines(e.target.value)}
                    placeholder="예: 수분 섭취 증가, 자극적인 음식 피하기"
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:border-blue-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-blue-500 to-cyan-500 text-white font-bold py-3 rounded-xl hover:shadow-lg transition disabled:opacity-50"
                >
                  {loading ? '저장 중...' : '💬 메시지 생성'}
                </button>
              </form>
            </div>
          ) : (
            <div className="bg-white rounded-3xl shadow-lg p-8 text-center">
              <p className="text-gray-500 text-lg">좌측에서 증상을 선택하세요</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
