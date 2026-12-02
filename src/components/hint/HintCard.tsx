import { DISEASE_COLORS } from "@/lib/colors";
import { GLOSSARY } from "@/lib/glossary";
import { SYMPTOM_SYSTEM, type DiseaseId, type SymptomId } from "@/lib/ids";
import { diseaseTopSymptoms, symptomPointsTo } from "@/lib/inference";
import { MODEL } from "@/lib/model";
import { SystemIcon } from "@/components/icons";
import { SYSTEM_COLORS } from "@/lib/colors";

export function PriorCard() {
  return (
    <div className="text-base leading-6 text-body">
      <p className="mb-2 font-display text-xl font-semibold text-ink">Prior probability</p>
      <p>The model's starting probability for a condition, before using this patient's profile facts or symptoms.</p>
    </div>
  );
}

function Bar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <li>
      <div className="flex items-baseline justify-between gap-3 text-sm leading-5 text-ink">
        <span>{label}</span>
        <span className="num font-semibold">{Math.round(value * 100)}%</span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#E8F2FF]">
        <div className="h-full rounded-full" style={{ width: `${Math.max(2, value * 100)}%`, backgroundColor: color }} />
      </div>
    </li>
  );
}

export function SymptomCard({ id }: { id: SymptomId }) {
  const g = GLOSSARY.symptoms[id];
  const system = SYMPTOM_SYSTEM[id];
  const points = symptomPointsTo(MODEL, id, 3);
  return (
    <div className="text-base leading-6 text-body">
      <div className="mb-2 flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-white" style={{ backgroundColor: SYSTEM_COLORS[system] }}>
          <SystemIcon system={system} size={22} />
        </span>
        <div>
          <p className="font-display text-xl font-semibold leading-6 text-ink">{g.name}</p>
          <p className="text-sm text-body">{GLOSSARY.systems[system].label}</p>
        </div>
      </div>
      <p>{g.definition}</p>
      <p className="mt-2 text-ink">
        <span className="font-semibold">For example: </span>
        {g.example}
      </p>
      <p className="mb-2 mt-3 text-sm font-semibold uppercase tracking-wide text-ink">Seen most in</p>
      <ul className="space-y-2">
        {points.map((p) => (
          <Bar key={p.id} label={GLOSSARY.diseases[p.id].name} value={p.p} color={DISEASE_COLORS[p.id].base} />
        ))}
      </ul>
    </div>
  );
}

export function DiseaseCard({ id }: { id: DiseaseId }) {
  const g = GLOSSARY.diseases[id];
  const c = DISEASE_COLORS[id];
  const top = diseaseTopSymptoms(MODEL, id, 5);
  return (
    <div className="text-base leading-6 text-body">
      <div className="mb-2 flex items-center gap-3">
        <span className="h-10 w-2 shrink-0 rounded-full" style={{ backgroundColor: c.base }} aria-hidden="true" />
        <p className="font-display text-xl font-semibold leading-6" style={{ color: c.ink }}>
          {g.name}
        </p>
      </div>
      <p>{g.description}</p>
      <p className="mt-2 text-ink">
        <span className="font-semibold">Usually: </span>
        {g.usual}
      </p>
      {g.per100 !== null && (
        <p className="mt-2 text-ink">
          <span className="num font-semibold">About {g.per100} in 100</span> people {g.per100Note}.
        </p>
      )}
      <p className="mb-2 mt-3 text-sm font-semibold uppercase tracking-wide text-ink">Top 5 symptoms</p>
      <ul className="space-y-2">
        {top.map((s) => (
          <Bar key={s.id} label={GLOSSARY.symptoms[s.id].name} value={s.p} color={c.base} />
        ))}
      </ul>
    </div>
  );
}
