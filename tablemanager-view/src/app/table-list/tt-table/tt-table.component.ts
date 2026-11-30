import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import {
  matchWinner,
  SetScore,
  SetsWon,
  setsWon,
  setWinner,
  setWonBy,
  Side,
} from '../../shared/result-entry/result-entry';
import { toGames, toSets } from '../match/games';
import { callNumber, isAtTable, isBeingPlayed } from '../../shared/match-state/match-state';
import { Match } from '../match/match.model';
import { Player } from '../match/player.model';
import { GameDialogComponent } from './game-dialog/game-dialog.component';
import { ResultDialogComponent } from './result-dialog/result-dialog.component';
import { Table } from './table.model';
import { MatCard, MatCardHeader, MatCardTitle, MatCardContent, MatCardActions } from '@angular/material/card';
import { MatBadge } from '@angular/material/badge';
import { MatChipSet, MatChip } from '@angular/material/chips';
import { MatchItemComponent } from './match-item/match-item.component';
import { NgClass } from '@angular/common';
import { MatButton } from '@angular/material/button';
import { ClubNamePipe } from '../club-name.pipe';
import { SinglePlayerPipe } from '../single-player.pipe';

interface Scoreboard {
  /** Always five Sets; Sets not played yet are 0:0 without a winner. */
  sets: (SetScore & { winner: Side | null })[];
  setsWon: SetsWon;
  winner: Side | null;
}

@Component({
  selector: 'app-tt-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './tt-table.component.html',
  styleUrls: ['./tt-table.component.scss'],
  imports: [
    MatCard,
    MatCardHeader,
    MatCardTitle,
    MatBadge,
    MatChipSet,
    MatChip,
    MatCardContent,
    MatchItemComponent,
    NgClass,
    MatCardActions,
    MatButton,
    ClubNamePipe,
    SinglePlayerPipe,
  ],
})
export class TtTableComponent {
  dialog = inject(MatDialog);
  private _table!: Table;

  // Computed once whenever the table changes, so the template reads fields instead of scanning the matches.
  /** The match being played on the table. */
  startedMatch: Match | null = null;
  /** The scoreboard of [startedMatch]. */
  scoreboard: Scoreboard | null = null;
  /** Whether the start of [startedMatch] can be undone: no Set has been entered yet. */
  canUndoStart = false;
  /** Whether a match waiting at the table has had its second or third call. */
  secondCall = false;
  thirdCall = false;

  @Input({ required: true })
  set table(table: Table) {
    this._table = table;
    this.startedMatch = table.matches.find(isBeingPlayed) ?? null;
    this.secondCall = table.matches.some((match) => isAtTable(match) && callNumber(match) === 2);
    this.thirdCall = table.matches.some((match) => isAtTable(match) && callNumber(match) === 3);
    this.scoreboard = this.buildScoreboard();
    this.canUndoStart = this.startedMatch !== null && this.startedMatch.result.games.length === 0;
  }

  get table(): Table {
    return this._table;
  }

  @Output()
  updateMatchResult = new EventEmitter();

  @Output()
  finishMatch = new EventEmitter();

  @Output()
  startMatchOnTable = new EventEmitter();

  @Output()
  callPlayersForMatch = new EventEmitter();

  @Output()
  undoStart = new EventEmitter();

  maxGames = [0, 1, 2, 3, 4];

  private buildScoreboard(): Scoreboard | null {
    const match = this.startedMatch;
    if (!match) {
      return null;
    }
    const sets = toSets(match.result.games);
    const empty: SetScore = { pointsPlayer1: 0, pointsPlayer2: 0 };
    return {
      sets: this.maxGames.map((index) => {
        const set = sets[index] ?? empty;
        return { ...set, winner: setWinner(set) };
      }),
      setsWon: setsWon(sets),
      winner: matchWinner(sets),
    };
  }

  openResultDialog() {
    const match = this.startedMatch;
    if (!match) {
      return;
    }
    const dialogRef = this.dialog.open(ResultDialogComponent, {
      width: '400px',
      data: match,
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.updateMatchResult.emit({
          matchId: match.match_id,
          result,
        });
      }
    });
  }

  openGameDialog(playerWon: Player[], isPlayerA: boolean) {
    const dialogRef = this.dialog.open(GameDialogComponent, {
      width: '400px',
      data: {
        player: playerWon,
        gameNr: this.getGameNumber(),
        isPlayerA,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      const match = this.startedMatch;
      if (result && match) {
        const newGame = toGames([setWonBy(result.isPlayerA ? 1 : 2, Number(result.result))]);
        const newGames = match.result.games.concat(newGame);
        this.updateMatchResult.emit({
          matchId: match.match_id,
          result: {
            games: newGames,
          },
        });
      }
    });
  }

  startMatch(matchId: number) {
    this.startMatchOnTable.emit({
      tableId: this.table.table_id,
      matchId,
    });
  }

  endMatch() {
    this.finishMatch.emit(this.startedMatch);
  }

  /** The index of the Set being entered: the first Set without a winner, else the one after the last. */
  private getGameNumber() {
    const sets = toSets(this.startedMatch?.result.games ?? []);
    const index = sets.findIndex((set) => setWinner(set) === null);
    return index >= 0 ? index : sets.length;
  }

  /** "Zurück": the match was started by mistake and waits at the table again, as long as no Set is entered. */
  undoStartOfMatch() {
    if (this.startedMatch && this.canUndoStart) {
      this.undoStart.emit({ matchId: this.startedMatch.match_id });
    }
  }
}
