import { Component, Input, inject, ChangeDetectionStrategy } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { SidePlayer } from '../data/player.model';
import { Store } from '@ngrx/store';
import { getTypeColorsMapState } from '../../app-state.reducer';
import { TypeColorMap } from '../../settings/settings.model';
import { TypeColorDirective } from '../directives/type-color.directive';

@Component({
  selector: 'toma-team-item',
  templateUrl: './team-item.component.html',
  styleUrls: ['./team-item.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TypeColorDirective],
})
export class TeamItemComponent {
  private store = inject<Store<any>>(Store);

  @Input() team: SidePlayer[] = [];

  @Input() showDisciplines: boolean = false;

  @Input() showClubs = false;

  @Input() result?: string | number | null;

  /** The discipline colors, for the squares of the disciplines a player is still in. */
  typeColors = toSignal(this.store.select(getTypeColorsMapState), { initialValue: {} as TypeColorMap });
}
