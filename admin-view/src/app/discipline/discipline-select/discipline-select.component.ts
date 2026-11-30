import { Component, EventEmitter, Input, Output, ChangeDetectionStrategy } from '@angular/core';
import { Discipline } from '../discipline.model';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatSelect, MatOption } from '@angular/material/select';
import { MatMiniFabButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';

@Component({
  selector: 'toma-discipline-select',
  templateUrl: './discipline-select.component.html',
  styleUrls: ['./discipline-select.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatFormField, MatLabel, MatSelect, MatOption, MatMiniFabButton, MatIcon],
})
export class DisciplineSelectComponent {
  selectedDiscipline?: number;
  openDisciplines: Discipline[] = [];

  _disciplines: Discipline[] = [];
  private _showWaitingList = false;
  /** Whether the administrator chose the selection, rather than it being the first entry by default. */
  private chosen = false;

  get disciplines(): Discipline[] {
    return this._disciplines;
  }

  @Input()
  set disciplines(value: Discipline[]) {
    this._disciplines = value;
    this.refreshSelectBox();
  }

  @Input()
  set showWaitingList(value: boolean) {
    this._showWaitingList = value;
    this.refreshSelectBox();
  }

  get showWaitingList() {
    return this._showWaitingList;
  }

  @Input()
  showAll = false;

  @Output()
  disciplineChanged = new EventEmitter<number>();

  @Output()
  disciplineRefresh = new EventEmitter<number>();

  constructor() {}

  /** The selection as a number; NaN without one. */
  selectedNumber(): number {
    return Number(this.selectedDiscipline);
  }

  private refreshSelectBox() {
    let disciplines = this._disciplines;
    if (!this.showAll && disciplines) {
      disciplines = this.disciplines.filter((discipline) => discipline.active);
    }
    const result: Discipline[] = [];
    if (this.showWaitingList) {
      result.push({
        id: -1,
        name: 'Warteschlange',
        kind: 0,
        active: true,
      });
    }
    result.push({
      id: 0,
      name: 'Alle',
      kind: 0,
      active: true,
    });
    this.openDisciplines = result.concat(disciplines);
    // a reload keeps a chosen discipline while it is still offered; otherwise the first entry is selected
    if (this.chosen && this.openDisciplines.some((discipline) => discipline.id === this.selectedNumber())) {
      return;
    }
    this.chosen = false;
    this.selectedDiscipline = this.openDisciplines[0].id;
    this.disciplineChanged.emit(this.selectedDiscipline);
  }

  /** The administrator chose a discipline; reloads keep it. */
  onSelectionChange() {
    this.chosen = true;
    this.disciplineChanged.emit(this.selectedNumber());
  }
}
