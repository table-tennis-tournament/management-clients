import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';

@Component({
  standalone: false,
  selector: 'app-tab-item',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './tab-item.component.html',
})
export class TabItemComponent implements OnInit {
  constructor() {}

  ngOnInit() {}
}
