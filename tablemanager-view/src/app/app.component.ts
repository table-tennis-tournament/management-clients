import { Component, OnInit, inject, ChangeDetectionStrategy } from '@angular/core';
import { TableUpdatesService } from './table-list/table-updates.service';
import { NavigationComponent } from './navigation/navigation.component';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NavigationComponent],
})
export class AppComponent implements OnInit {
  private tableUpdates = inject(TableUpdatesService);

  ngOnInit(): void {
    this.tableUpdates.start();
  }
}
