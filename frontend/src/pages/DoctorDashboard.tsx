import React, { useState, useEffect } from 'react';
import { doctorService, sharingService } from '../services/api';

export function DoctorDashboard() {
  const [reviewData, setReviewData] = useState<any>(null);
  const [decision, setDecision] = useState<'approved' | 'rejected'>('approved');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<any | null>(null);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();

    setLoading(true);
    try {
      await doctorService.submitReview(1, decision, notes);
      setNotes('');
      setDecision('approved');
    } catch (error) {
      console.error('검토 제출 실패:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateSummary = async () => {
    try {
      const data = await sharingService.getSummary(1);
      setSummary(data);
    } catch (error) {
      console.error('요약지 생성 실패:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-200 via-purple-100 to-indigo-100 p-6">
      {/* 헤더 */}
      <div className="max-w-6xl mx-auto mb-8">
        <div className="bg-white rounded-3xl shadow-lg p-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">주치의 대시보드</h1>
            <p className="text-gray-600 mt-1">환자 증상을 최종 검토하고 판단하세요</p>
          </div>
          <div className="text-5xl">👨‍⚕️</div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 검토 정보 */}
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">👤 환자 정보</h2>
          <div className="bg-white rounded-3xl shadow-lg p-6 space-y-5">
            {/* 환자 정보 카드 */}
            <div className="bg-pink-50 rounded-2xl p-5 border-l-4 border-pink-500">
              <p className="text-sm font-semibold text-pink-900 mb-3">👤 환자 정보</p>
              <div className="space-y-2 text-sm">
                <p><span className="font-semibold text-gray-900">이름:</span> 김○○</p>
                <p><span className="font-semibold text-gray-900">나이:</span> 64세 (F)</p>
                <p><span className="font-semibold text-gray-900">등록번호:</span> 11111111</p>
                <p><span className="font-semibold text-gray-900">진단:</span> Diffuse large B-cell lymphoma</p>
              </div>
            </div>

            {/* 치료 정보 */}
            <div className="bg-blue-50 rounded-2xl p-5 border-l-4 border-blue-500">
              <p className="text-sm font-semibold text-blue-900 mb-3">💊 치료 과정</p>
              <div className="space-y-2 text-sm">
                <p><span className="font-semibold text-gray-900">처방:</span> R-CHOP 3차 진행 중</p>
                <p><span className="font-semibold text-gray-900">최근 투여:</span> 2026-03-30 (11일 경과)</p>
              </div>
            </div>

            {/* 현재 증상 */}
            <div className="bg-yellow-50 rounded-2xl p-5 border-l-4 border-yellow-500">
              <p className="text-sm font-semibold text-yellow-900 mb-3">⚠️ 현재 증상</p>
              <div className="space-y-2 text-sm">
                <p>🔴 설사 (5회 이상)</p>
                <p>🟠 속쓰림</p>
                <p><span className="font-semibold text-gray-900">기간:</span> 2일</p>
              </div>
            </div>

            {/* AI 분석 */}
            <div className="bg-purple-50 rounded-2xl p-5 border-l-4 border-purple-500">
              <p className="text-sm font-semibold text-purple-900 mb-3">🤖 AI 분석 결과</p>
              <div className="space-y-2 text-sm">
                <p><span className="font-semibold text-gray-900">평가:</span> 중등도 가능성</p>
                <p className="text-xs text-purple-700">항암치료 중으로 탈수 및 감염 위험 고려 필요</p>
              </div>
            </div>
          </div>
        </div>

        {/* 의사 판단 */}
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">✓ 의사 판단</h2>
          <div className="bg-white rounded-3xl shadow-lg p-6 space-y-6">
            <form onSubmit={handleSubmitReview} className="space-y-5">
              {/* 판단 선택 */}
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-3">
                  최종 판단
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setDecision('approved')}
                    className={`py-3 px-4 rounded-xl font-semibold transition ${
                      decision === 'approved'
                        ? 'bg-green-500 text-white shadow-lg'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    ✓ 승인
                  </button>
                  <button
                    type="button"
                    onClick={() => setDecision('rejected')}
                    className={`py-3 px-4 rounded-xl font-semibold transition ${
                      decision === 'rejected'
                        ? 'bg-red-500 text-white shadow-lg'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    ✕ 거절
                  </button>
                </div>
              </div>

              {/* 의료진 노트 */}
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  의료진 노트
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="의료적 판단 및 추가 사항을 입력하세요..."
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:border-blue-500 resize-none"
                  rows={4}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-bold py-3 rounded-xl hover:shadow-lg transition disabled:opacity-50"
              >
                {loading ? '제출 중...' : '✓ 판단 제출 및 전송'}
              </button>
            </form>

            {/* 요약지 생성 */}
            <button
              onClick={handleGenerateSummary}
              className="w-full bg-gradient-to-r from-orange-400 to-red-400 text-white font-bold py-3 rounded-xl hover:shadow-lg transition"
            >
              🔒 병원 공유 요약지 생성
            </button>

            {/* 생성된 요약지 */}
            {summary && (
              <div className="bg-yellow-50 rounded-2xl p-5 border-l-4 border-yellow-500">
                <p className="text-sm font-semibold text-yellow-900 mb-3">📄 생성된 요약지</p>
                <div className="text-xs space-y-2 text-gray-700">
                  <p><span className="font-semibold">환자:</span> {summary.patientInfo?.name}</p>
                  <p><span className="font-semibold">증상:</span> {summary.symptomInfo?.symptoms?.join(', ')}</p>
                  <p><span className="font-semibold">심각도:</span> {summary.symptomInfo?.severity}</p>
                  <p className="mt-2 italic">공유 가능한 상태입니다</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
