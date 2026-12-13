import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { SetScore, SetsWon, setWinner, setWonBy, Side } from '@ttt/shared/result-entry/result-entry';
import { callNumber } from '@ttt/shared/match-state/match-state';
import { Match } from '../match/match.model';
import { CallRequest, MatchResult, MatchStart } from '../match/match-commands';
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
  /** Always five Sets; Sets not played yet are 0:0 without a winner. Sets won and the winner come from the backend. */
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
  /** The match being played at the table. */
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
    this.startedMatch = table.playing;
    this.secondCall = table.waiting.some((match) => callNumber(match) === 2);
    this.thirdCall = table.waiting.some((match) => callNumber(match) === 3);
    this.scoreboard = this.buildScoreboard();
    this.canUndoStart = this.startedMatch !== null && this.startedMatch.sets.length === 0;
  }

  get table(): Table {
    return this._table;
  }

  @Output()
  updateMatchResult = new EventEmitter<MatchResult>();

  @Output()
  finishMatch = new EventEmitter<Match | null>();

  @Output()
  startMatchOnTable = new EventEmitter<MatchStart>();

  @Output()
  callPlayersForMatch = new EventEmitter<CallRequest>();

  @Output()
  undoStart = new EventEmitter<{ matchId: number }>();

  maxGames = [0, 1, 2, 3, 4];

  private buildScoreboard(): Scoreboard | null {
    const match = this.startedMatch;
    if (!match) {
      return null;
    }
    const empty: SetScore = { pointsPlayer1: 0, pointsPlayer2: 0 };
    return {
      sets: this.maxGames.map((index) => {
        const set = match.sets[index] ?? empty;
        return { ...set, winner: setWinner(set) };
      }),
      setsWon: match.setsWon,
      winner: match.winner,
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

    dialogRef.afterClosed().subscribe((sets: SetScore[] | undefined) => {
      if (sets) {
        this.updateMatchResult.emit({ matchId: match.id, sets });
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
        const sets = [...match.sets, setWonBy(result.isPlayerA ? 1 : 2, Number(result.result))];
        this.updateMatchResult.emit({ matchId: match.id, sets });
      }
    });
  }

  startMatch(matchId: number) {
    this.startMatchOnTable.emit({
      tableId: this.table.id,
      matchId,
    });
  }

  endMatch() {
    this.finishMatch.emit(this.startedMatch);
  }

  /** The index of the Set being entered: the first Set without a winner, else the one after the last. */
  private getGameNumber() {
    const sets = this.startedMatch?.sets ?? [];
    const index = sets.findIndex((set) => setWinner(set) === null);
    return index >= 0 ? index : sets.length;
  }

  /** "Zurück": the match was started by mistake and waits at the table again, as long as no Set is entered. */
  undoStartOfMatch() {
    if (this.startedMatch && this.canUndoStart) {
      this.undoStart.emit({ matchId: this.startedMatch.id });
    }
  }
}
