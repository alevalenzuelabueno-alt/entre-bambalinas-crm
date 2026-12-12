export default function Barra({ valor, max, texto, color = "bg-indigo-500" }: { valor: number; max: number; texto?: string; color?: string }) {
  const w = max > 0 ? Math.max(2, (100 * valor) / max) : 0;
  return (
    <div className="flex items-center gap-2">
      <div className="h-3 flex-1 rounded bg-zinc-100">
        <div className={`h-3 rounded ${color}`} style={{ width: `${w}%` }} />
      </div>
      <span className="w-20 text-right text-xs tabular-nums text-zinc-700">{texto ?? valor}</span>
    </div>
  );
}
