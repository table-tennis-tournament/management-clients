import { Component, Input, OnInit, inject, ChangeDetectionStrategy } from '@angular/core';
import { SidePlayer } from '../data/player.model';
import { Store } from '@ngrx/store';
import { getTypeColorsMapState } from '../../app-state.reducer';
import { TypeColorMap } from '../../settings/settings.model';
import { TypeColorDirective } from '../directives/type-color.directive';

@Component({
  selector: 'toma-team-item',
  templateUrl: './team-item.component.html',
  styleUrls: ['./team-item.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [TypeColorDirective],
})
export class TeamItemComponent implements OnInit {
  private store = inject<Store<any>>(Store);

  @Input() team: SidePlayer[] = [];

  @Input() showDisciplines: boolean = false;

  @Input() showClubs = false;

  @Input() result?: string | number | null;

  typeColor: string[] = [];

  typeColors: TypeColorMap = {};

  ngOnInit() {
    this.store.select(getTypeColorsMapState).subscribe((x) => (this.typeColors = x));
  }
}
