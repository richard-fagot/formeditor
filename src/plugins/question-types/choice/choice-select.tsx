import { OTHER_VALUE } from '../../../core/model';
import { dontKnowLabel, type FieldProps } from '../../../plugin-api';
import { Input, Select } from '../../../ui-kit';
import { OTHER_LABEL, sectionsOf, selectedOf, type Choice, type Item } from './selection';

/** Valeur de l'entrée « Ne sais pas » dans la liste (les autres entrées ont pour valeur leur indice). */
const DONT_KNOW = 'nsp';
/** Trait séparateur avant « Autre (préciser) » : entrée désactivée (rendu identique dans tous les navigateurs). */
const RULE = '──────────';

/**
 * Choix unique en liste déroulante (EVO-031) : liste native du navigateur, entrée vide tant que rien n'est choisi,
 * options dans l'ordre (un intertitre `optgroup` par groupe visible), puis « Autre » après un trait, puis « Ne sais pas ».
 * Mêmes réponses que les boutons radio ; précision de « Autre » juste sous la liste.
 */
export function ChoiceSelect({ question, items, value, other, group, onChange, env, inputId, dontKnow, onDontKnow }: FieldProps<Choice> & { items: Item[] }) {
  const selected = dontKnow ? undefined : selectedOf(items, typeof value === 'string' ? [value] : [], [group])[0];
  const hasOther = selected !== undefined && items[selected]!.value === OTHER_VALUE;
  const last = items.length - 1;
  const otherAt = last >= 0 && items[last]!.value === OTHER_VALUE ? last : undefined;
  const listed = otherAt === undefined ? items : items.slice(0, otherAt);
  const pick = (v: string) => {
    if (v === DONT_KNOW) return onDontKnow?.(true);
    if (v === '') return onChange(null, undefined, undefined);
    const c = items[Number(v)]!;
    onChange(c.value, c.value === OTHER_VALUE ? other : undefined, c.group);
  };
  const option = (i: number) => <option key={i} value={String(i)}>{items[i]!.text}</option>;
  return (
    <div className="space-y-2">
      <Select id={inputId} data-testid="choice-select" className="w-full" value={dontKnow ? DONT_KNOW : selected === undefined ? '' : String(selected)}
        onChange={(e) => pick(e.target.value)}>
        <option value="" />
        {sectionsOf(listed).map((s, k) => (s.title === undefined ? s.indexes.map(option) : (
          <optgroup key={`g${k}`} label={s.title}>{s.indexes.map(option)}</optgroup>
        )))}
        {otherAt !== undefined && otherAt > 0 && <option disabled data-testid="choice-select-rule">{RULE}</option>}
        {otherAt !== undefined && option(otherAt)}
        {question.dontKnow && <option value={DONT_KNOW}>{env.label(dontKnowLabel(question))}</option>}
      </Select>
      {hasOther && (
        <Input autoFocus aria-label={env.label(question.other?.label ?? OTHER_LABEL)} value={other ?? ''} onChange={(e) => onChange(value, e.target.value, group)} />
      )}
    </div>
  );
}
