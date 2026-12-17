import type { LocalizedText } from '../../core/model';
import { questionnaireFileName } from '../../format';

// Nom du fichier de l'image du logigramme (EVO-004, spec §6.4). Fonctions pures.

/** Caractères interdits dans un nom de fichier (Windows, macOS, Linux) et caractères de contrôle. */
// eslint-disable-next-line no-control-regex
const FORBIDDEN = /[\\/:*?"<>|\u0000-\u001f\u007f]/g;

/** Remplace les caractères interdits par `_`, réduit les espaces, retire espaces et points en fin de nom. */
export function safeFileName(s: string): string {
  return s.replace(FORBIDDEN, '_').replace(/\s+/g, ' ').trim().replace(/[ .]+$/, '');
}

/** Version du questionnaire exporté (EVO-023) ; le statut ne figure plus dans le nom (EVO-033). */
export interface ImageVersion {
  version?: string;
}

/**
 * `<projet> - <questionnaire> - <version>.png` (EVO-023, EVO-033 : sans statut ni date) ; version vide → segment omis ;
 * nom de projet vide → `projet`. Segment version repris de `questionnaireFileName` (EVO-022).
 */
export function imageFileName(project: string, title: string, q: ImageVersion): string {
  const name = questionnaireFileName({ key: safeFileName(title) || 'questionnaire', version: q.version });
  return `${safeFileName(project) || 'projet'} - ${name.replace(/\.json$/, '')}.png`;
}

/** Titre dessiné (EVO-023) : `<titre> — <version> — <statut>`, version vide omise ; `statusLabel` dans la langue de l'interface. */
export function imageHeading(title: string, version: string | undefined, statusLabel: string): string {
  return [title, version?.trim(), statusLabel].filter(Boolean).join(' — ');
}

/** Titre du questionnaire dans la langue affichée, sinon la langue par défaut, sinon sa clé. */
export function imageTitle(q: { key: string; title: LocalizedText }, lang: string, defaultLang: string): string {
  return q.title[lang]?.trim() || q.title[defaultLang]?.trim() || q.key;
}
