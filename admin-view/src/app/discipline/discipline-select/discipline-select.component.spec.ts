import { TestBed } from '@angular/core/testing';
import { DisciplineSelectComponent } from './discipline-select.component';
import { Discipline } from '../discipline.model';

describe('the discipline select', () => {
  let select: DisciplineSelectComponent;
  let emitted: number[];
  const herren: Discipline = { id: 1, name: 'Herren A', kind: 1, active: true };
  const damen: Discipline = { id: 2, name: 'Damen A', kind: 1, active: true };

  beforeEach(() => {
    select = TestBed.runInInjectionContext(() => new DisciplineSelectComponent());
    emitted = [];
    select.disciplineChanged.subscribe((id) => emitted.push(id));
    select.showWaitingList = true;
    select.disciplines = [herren, damen];
  });

  const choose = (id: number) => {
    select.selectedDiscipline = id;
    select.onSelectionChange();
  };

  it('selects the first entry, the queue, by default', () => {
    expect(select.selectedNumber()).toBe(-1);
    expect(emitted.at(-1)).toBe(-1);
  });

  // regression: every reload of the disciplines (a player registered elsewhere) jumped back to the queue
  it('keeps a chosen discipline when the disciplines are reloaded', () => {
    choose(2);
    emitted = [];

    select.disciplines = [herren, { ...damen }];

    expect(select.selectedNumber()).toBe(2);
    expect(emitted).toEqual([]);
  });

  it('selects the first entry again when the chosen discipline is gone', () => {
    choose(2);
    emitted = [];

    select.disciplines = [herren];

    expect(select.selectedNumber()).toBe(-1);
    expect(emitted).toEqual([-1]);
  });
});
