export default function Home() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-gray-800 mb-4">
          Hello Friend! 👋
        </h1>
        <p className="text-xl text-gray-600 mb-8">
          イマジナリーフレンズと一緒に走ろう
        </p>
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md mx-auto">
          <h2 className="text-2xl font-semibold text-gray-700 mb-4">
            🏃‍♂️ ランニング相棒アプリ
          </h2>
          <p className="text-gray-600">
            AIがあなたのランニングを励まし、<br />
            一緒に走ったような体験を提供します
          </p>
        </div>
      </div>
    </div>
  );
}
