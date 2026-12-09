import { useState } from 'react';
import { runCommand } from '../../app/commands';
import { useStore, useT } from '../../app/store';
import { ContextMenu, MenuButton } from '../../ui-kit';

/**
 * Menu « Questionnaire » de la barre de projet (EVO-030-011 à 016) : un item par questionnaire, ouvert ou fermé,
 * dans l'ordre du projet ; le choisir ouvre ou active son onglet ; clic droit : « Dupliquer », « Supprimer ».
 */
export function QuestionnaireMenu() {
  const t = useT();
  const [ctx, setCtx] = useState<{ x: number; y: number; id: string }>();
  const items = (close: () => void) => {
    const { ws, contentLang } = useStore.getState();
    return ws.questionnaires.map((q) => ({
      label: q.title[contentLang] ?? q.title[ws.project.defaultLanguage] ?? q.key,
      onSelect: () => void runCommand('tab.show', `q:${q.id}`),
      onContextMenu: (e: React.MouseEvent) => {
        e.preventDefault();
        close();
        setCtx({ x: e.clientX, y: e.clientY, id: q.id });
      },
    }));
  };
  return (
    <>
      <MenuButton label={t('menu.questionnaire')} items={items} testId="menu-questionnaire" />
      <ContextMenu at={ctx} onClose={() => setCtx(undefined)} items={[
        { label: t('node.duplicate'), onSelect: () => void runCommand('questionnaire.duplicate', ctx!.id) },
        { label: t('props.delete'), onSelect: () => void runCommand('questionnaire.delete', ctx!.id) },
      ]} />
    </>
  );
}
