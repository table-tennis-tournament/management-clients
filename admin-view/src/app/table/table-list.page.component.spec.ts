import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { Store } from '@ngrx/store';
import { NotificationService } from '../shared/notification.service';
import { of, Subject } from 'rxjs';
import { TableListPageComponent } from './table-list.page.component';
import { TableService } from './table.service';
import { TableMatch, TableStatus } from '@ttt/shared/table-status/table-status';
import { resultEntryOfTableMatch } from './table-list/result-modal/ttmatch-result.model';
import { TableMatchEvent } from './redux/table.match.event';
import {
  AssignMatchToTable,
  AssignToSecondTable,
  FreeTable,
  LoadTables,
  LockTable,
  PrintTable,
  RemoveMatchFromTable,
  ResultForMatch,
  TakeBackTable,
  UnLockTable,
} from './redux/table.actions';
import { ResultModalComponent } from './table-list/result-modal/result-modal.component';
import { SelectMatchModalComponent } from './table-list/select-match-modal/select-match-modal.component';
import { SelectTableModalComponent } from './table-list/select-table-modal/select-table-modal.component';
import { aTable, aTableMatch } from '../testing/test-data';

describe('the tables page', () => {
  let page: TableListPageComponent;
  let dispatched: unknown[];
  let notifications: { error: ReturnType<typeof vi.fn> };
  let dialogClosed: Subject<unknown>;
  let dialog: { open: ReturnType<typeof vi.fn> };
  let freeTables: TableStatus[];

  const match = (id: number, otherTableNumber: number | null = null): TableMatch =>
    aTableMatch({ id, otherTableNumber });
  /** Table 3 with [matches] waiting. */
  const table = (...matches: TableMatch[]): TableStatus => aTable({ id: 30, number: 3, waiting: matches });

  beforeEach(() => {
    dispatched = [];
    notifications = { error: vi.fn() };
    dialogClosed = new Subject();
    dialog = { open: vi.fn(() => ({ afterClosed: () => dialogClosed })) };
    freeTables = [aTable({ id: 50, number: 5 })];
    TestBed.configureTestingModule({
      providers: [
        { provide: Store, useValue: { dispatch: (action: unknown) => dispatched.push(action), select: vi.fn() } },
        { provide: TableService, useValue: { getFreeTables: () => of(freeTables) } },
        { provide: NotificationService, useValue: notifications },
        { provide: MatDialog, useValue: dialog },
      ],
    });
    page = TestBed.runInInjectionContext(() => new TableListPageComponent());
  });

  it('locks, unlocks and reloads the tables, and assigns a dropped match', () => {
    page.onLockTable(3);
    page.onUnLockTable(3);
    page.onTableRefresh();
    page.onAssignMatchToTable({ matchIds: [1], tableId: 30, tableNr: 3 });

    expect(dispatched).toEqual([
      new LockTable(3),
      new UnLockTable(3),
      new LoadTables(null),
      new AssignMatchToTable({ matchIds: [1], tableId: 30, tableNr: 3 }),
    ]);
  });

  describe('freeing and taking back', () => {
    it('frees the only match of a table without asking', () => {
      page.onFreeTable(table(match(1)));

      expect(dispatched).toEqual([new FreeTable(new TableMatchEvent([1], 30))]);
      expect(dialog.open).not.toHaveBeenCalled();
    });

    it('offers the match being played first, then the waiting ones', () => {
      const playing = aTableMatch({ id: 1, state: 'Started' });
      page.onFreeTable(aTable({ id: 30, playing, waiting: [match(2)] }));

      expect(dialog.open.mock.calls).toEqual([
        [SelectMatchModalComponent, { width: '400px', data: [playing, match(2)] }],
      ]);
    });

    it('asks which matches to take back when a table has several', () => {
      const matches = [match(1), match(2)];
      page.onTakeBackTable(table(...matches));

      expect(dialog.open.mock.calls).toEqual([[SelectMatchModalComponent, { width: '400px', data: matches }]]);
      dialogClosed.next([matches[1]]);
      expect(dispatched).toEqual([new TakeBackTable(new TableMatchEvent([2], 30))]);
    });

    it('does nothing when the choice is cancelled or empty', () => {
      page.onTakeBackTable(table(match(1), match(2)));
      dialogClosed.next(undefined);
      dialogClosed.next([]);

      expect(dispatched).toEqual([]);
    });

    it('takes only the matches waiting at two tables off this table ("Entfernen")', () => {
      page.onRemoveFromTable(table(match(1), match(2, 4)));

      expect(dispatched).toEqual([new RemoveMatchFromTable(new TableMatchEvent([2], 30))]);
    });
  });

  it('prints the match of a table with one match, and nothing for several', () => {
    page.onPrintTable(table(match(1)));
    page.onPrintTable(table(match(1), match(2)));

    expect(dispatched).toEqual([new PrintTable({ matchId: 1 })]);
  });

  describe('entering a result', () => {
    it('opens the result dialog, kampflos only where the page allows it, and saves the entered result', () => {
      const single = match(1);
      page.kampflosEntry = true;
      page.onResultForTable(table(single));

      expect(dialog.open.mock.calls).toEqual([
        [
          ResultModalComponent,
          { width: '500px', data: { match: resultEntryOfTableMatch(single), kampflosAllowed: true } },
        ],
      ]);
      const result = { match: single, result: [], kampflos: false };
      dialogClosed.next(result);
      expect(dispatched).toEqual([new ResultForMatch(result)]);
    });

    it('saves nothing when the dialog is cancelled', () => {
      page.onResultForTable(table(match(1)));
      dialogClosed.next(undefined);

      expect(dispatched).toEqual([]);
    });

    it('refuses a result for a table with several matches', () => {
      page.onResultForTable(table(match(1), match(2)));

      expect(dialog.open).not.toHaveBeenCalled();
      expect(notifications.error.mock.calls).toEqual([['Ergebnis für zwei Tische kann nicht eingegeben werden.']]);
    });
  });

  describe('a second table ("2.Tisch")', () => {
    const groupOfFour = () => ({ ...table(match(1), match(2)), secondTableAllowed: true });

    it('lets the group choose a free table and puts its matches there as well', () => {
      page.onAssignSecondTable(groupOfFour());

      expect(dialog.open.mock.calls).toEqual([[SelectTableModalComponent, { width: '250px', data: freeTables }]]);
      dialogClosed.next(5);
      expect(dispatched).toEqual([new AssignToSecondTable({ tableNr: 5, matchIds: [1, 2] })]);
    });

    it('does nothing when no table is chosen', () => {
      page.onAssignSecondTable(groupOfFour());
      dialogClosed.next(undefined);

      expect(dispatched).toEqual([]);
    });

    it('refuses a table whose matches may not get a second table', () => {
      page.onAssignSecondTable(table(match(1), match(2)));

      expect(dialog.open).not.toHaveBeenCalled();
      expect(notifications.error.mock.calls).toEqual([
        ['Nur eine Gruppe mit mindestens vier Spielern kann an zwei Tischen spielen.'],
      ]);
    });

    it('tells when no table is free', () => {
      freeTables = [];
      page.onAssignSecondTable(groupOfFour());

      expect(dialog.open).not.toHaveBeenCalled();
      expect(notifications.error.mock.calls).toEqual([['Es sind keine freien Tische verfügbar.']]);
    });
  });
});
