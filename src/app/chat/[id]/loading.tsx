export default function ChatLoading() {
  return (
    <div className="flex flex-col h-full animate-pulse">
      {/* Top bar skeleton */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-border">
        <div className="w-24 h-4 bg-surface rounded" />
        <div className="w-48 h-8 bg-surface rounded-lg" />
      </div>

      {/* Messages skeleton */}
      <div className="flex-1 overflow-hidden px-4 py-6">
        <div className="max-w-3xl mx-auto space-y-6">
          {/* User message skeleton */}
          <div className="flex justify-end">
            <div className="w-[60%] h-12 bg-surface rounded-2xl rounded-br-sm" />
          </div>

          {/* Assistant message skeleton */}
          <div className="flex gap-3">
            <div className="w-7 h-7 rounded-full bg-surface flex-shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="w-[80%] h-4 bg-surface rounded" />
              <div className="w-[65%] h-4 bg-surface rounded" />
              <div className="w-[45%] h-4 bg-surface rounded" />
            </div>
          </div>

          {/* User message skeleton */}
          <div className="flex justify-end">
            <div className="w-[45%] h-12 bg-surface rounded-2xl rounded-br-sm" />
          </div>

          {/* Assistant message skeleton */}
          <div className="flex gap-3">
            <div className="w-7 h-7 rounded-full bg-surface flex-shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="w-[90%] h-4 bg-surface rounded" />
              <div className="w-[70%] h-4 bg-surface rounded" />
              <div className="w-[55%] h-4 bg-surface rounded" />
              <div className="w-[40%] h-4 bg-surface rounded" />
            </div>
          </div>
        </div>
      </div>

      {/* Input skeleton */}
      <div className="border-t border-border px-4 py-3">
        <div className="max-w-3xl mx-auto h-12 bg-surface rounded-xl" />
      </div>
    </div>
  );
}
