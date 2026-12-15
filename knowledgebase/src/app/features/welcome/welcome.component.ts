import {Component, input} from '@angular/core';

import {RouterLink} from '@angular/router';

@Component({
  selector: 'app-welcome',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './welcome.component.html',
  styleUrl: './welcome.component.scss',
})
export class WelcomeComponent {

  public darkMode = input.required<boolean>();
  public loggedIn = input<boolean>(false);

}
