import {ChangeDetectionStrategy, Component, EventEmitter, Input, model, Output} from '@angular/core';

import {RouterLink} from '@angular/router';
import {PATHS} from '../../../utils/paths';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeaderComponent {

  PATH = PATHS;

  @Input()
  currentPath: string;

  @Input()
  isLoggedIn: boolean;

  @Input() communityUserName: string;

  @Output()
  logout = new EventEmitter<void>();

  @Output()
  toggleSidenav = new EventEmitter<void>();

  public darkMode = model<boolean>();

  emitLogout() {
    this.logout.emit();
  }

  toggleDarkMode() {
    this.darkMode.set(!this.darkMode());
  }

}
